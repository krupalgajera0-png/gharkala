"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin, auditLog } from "@/lib/auth";
import { notify } from "@/lib/notify";

type ActionResult = { ok?: boolean; error?: string };

/* ================= SELLERS (FR-ADM-01) ================= */

export async function reviewSeller(
  sellerId: string,
  decision: "approved" | "rejected" | "suspended" | "pending",
  reason?: string
) {
  const { userId } = await requireAdmin();
  const db = createAdminClient();

  const { data: seller } = await db
    .from("seller_profiles")
    .select("id, user_id, shop_name")
    .eq("id", sellerId)
    .single();
  if (!seller) return { error: "Seller not found" };

  await db
    .from("seller_profiles")
    .update({
      status: decision,
      rejection_reason: decision === "rejected" ? (reason ?? null) : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", sellerId);

  if (decision === "approved")
    await db.from("profiles").update({ is_seller: true }).eq("id", seller.user_id);

  // hide products of suspended/rejected sellers
  if (decision === "suspended" || decision === "rejected")
    await db
      .from("products")
      .update({ status: "hidden" })
      .eq("seller_id", sellerId)
      .eq("status", "live");

  const { data: prof } = await db
    .from("profiles")
    .select("mobile")
    .eq("id", seller.user_id)
    .single();

  await notify({
    userId: seller.user_id,
    type: "seller_status",
    title:
      decision === "approved"
        ? "🎉 Your shop is approved!"
        : decision === "rejected"
          ? "Your application was not approved"
          : decision === "suspended"
            ? "Your shop has been suspended"
            : "Your application is under review",
    body: reason || (decision === "approved" ? "You can now add products." : undefined),
    link: "/seller",
    phone: prof?.mobile,
  });

  await auditLog(userId, `seller_${decision}`, "seller_profiles", sellerId, { reason });
  revalidatePath("/admin/sellers");
  return { ok: true };
}

/* ================= PRODUCTS (FR-ADM-01/02) ================= */

export async function reviewProduct(
  productId: string,
  decision: "live" | "rejected" | "hidden" | "pending",
  reason?: string
) {
  const { userId } = await requireAdmin();
  const db = createAdminClient();

  const { data: product } = await db
    .from("products")
    .select("id, title, seller_profiles!inner(user_id, shop_name)")
    .eq("id", productId)
    .single();
  if (!product) return { error: "Product not found" };

  await db
    .from("products")
    .update({
      status: decision,
      rejection_reason: decision === "rejected" ? (reason ?? null) : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", productId);

  const sp = product.seller_profiles as unknown as { user_id: string };
  const { data: prof } = await db.from("profiles").select("mobile").eq("id", sp.user_id).single();

  await notify({
    userId: sp.user_id,
    type: "product_status",
    title:
      decision === "live"
        ? `✓ "${product.title}" is now live!`
        : decision === "rejected"
          ? `"${product.title}" needs changes`
          : `"${product.title}" status updated`,
    body: reason,
    link: "/seller/products",
    phone: prof?.mobile,
  });

  await auditLog(userId, `product_${decision}`, "products", productId, { reason });
  revalidatePath("/admin/products");
  return { ok: true };
}

export async function toggleFeatured(productId: string, featured: boolean) {
  const { userId } = await requireAdmin();
  const db = createAdminClient();
  await db.from("products").update({ featured }).eq("id", productId);
  await auditLog(userId, featured ? "product_featured" : "product_unfeatured", "products", productId);
  revalidatePath("/admin/products");
  return { ok: true };
}

/* ================= ORDERS & DELIVERY (FR-ADM-03/04, FR-ORD-01) ================= */

const ITEM_FLOW: Record<string, string[]> = {
  placed: ["accepted", "cancelled", "rejected"],
  accepted: ["ready", "cancelled"],
  ready: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: ["refunded"],
};

export async function adminSetItemStatus(
  orderItemId: string,
  newStatus: "accepted" | "ready" | "out_for_delivery" | "delivered" | "cancelled" | "refunded",
  reason?: string
): Promise<ActionResult> {
  const { userId } = await requireAdmin();
  const db = createAdminClient();

  const { data: item } = await db
    .from("order_items")
    .select("*, orders!inner(id, order_no, customer_id, customer_phone, payment_mode, payment_status), seller_profiles!inner(id, user_id, shop_name)")
    .eq("id", orderItemId)
    .single();
  if (!item) return { error: "Item not found" };

  const allowed = ITEM_FLOW[item.item_status] ?? [];
  if (!allowed.includes(newStatus))
    return { error: `Cannot move from ${item.item_status} to ${newStatus}` };

  const order = item.orders as unknown as {
    id: string;
    order_no: number;
    customer_id: string;
    customer_phone: string;
    payment_mode: string;
    payment_status: string;
  };
  const sellerP = item.seller_profiles as unknown as {
    id: string;
    user_id: string;
    shop_name: string;
  };

  const ts = new Date().toISOString();
  const patch: Record<string, unknown> = { item_status: newStatus };
  if (newStatus === "accepted") patch.accepted_at = ts;
  if (newStatus === "ready") patch.ready_at = ts;
  if (newStatus === "out_for_delivery") patch.out_for_delivery_at = ts;
  if (newStatus === "delivered") patch.delivered_at = ts;
  if (newStatus === "cancelled") {
    patch.cancelled_at = ts;
    patch.reject_reason = reason ?? "Cancelled by admin";
  }

  await db.from("order_items").update(patch).eq("id", orderItemId);

  // Cancelled → restore stock
  if (newStatus === "cancelled") {
    const { data: prod } = await db
      .from("products")
      .select("stock")
      .eq("id", item.product_id)
      .single();
    if (prod)
      await db
        .from("products")
        .update({ stock: prod.stock + item.qty })
        .eq("id", item.product_id);
  }

  // Delivered → create payout record (3.4)
  if (newStatus === "delivered") {
    await db.from("payouts").insert({
      seller_id: item.seller_id,
      order_item_id: item.id,
      amount: item.seller_margin,
      status: "due",
    });
  }

  // Refunded → reverse/withhold payout (3.5.3)
  if (newStatus === "refunded") {
    const { data: payout } = await db
      .from("payouts")
      .select("id, status")
      .eq("order_item_id", item.id)
      .single();
    if (payout) {
      await db
        .from("payouts")
        .update({
          status: payout.status === "paid" ? "reversed" : "withheld",
          withheld_reason: reason ?? "Refund issued",
        })
        .eq("id", payout.id);
    }
  }

  // Mark parent order completed when all items reached a terminal state
  const { data: siblings } = await db
    .from("order_items")
    .select("item_status")
    .eq("order_id", order.id);
  const terminal = ["delivered", "cancelled", "rejected", "refunded"];
  if (siblings && siblings.every((s) => terminal.includes(s.item_status))) {
    const anyDelivered = siblings.some((s) => s.item_status === "delivered");
    await db
      .from("orders")
      .update({ status: anyDelivered ? "completed" : "cancelled" })
      .eq("id", order.id);
  }

  // Notify customer + seller (FR-ORD-02)
  const labels: Record<string, string> = {
    accepted: "accepted",
    ready: "ready for pickup",
    out_for_delivery: "out for delivery 🛵",
    delivered: "delivered ✓",
    cancelled: "cancelled",
    refunded: "refunded",
  };
  await notify({
    userId: order.customer_id,
    type: "order_update",
    title: `Order #${order.order_no}: ${item.product_title} ${labels[newStatus]}`,
    body: reason,
    link: `/orders/${order.id}`,
    phone: order.customer_phone,
  });
  const { data: sellerProf } = await db
    .from("profiles")
    .select("mobile")
    .eq("id", sellerP.user_id)
    .single();
  await notify({
    userId: sellerP.user_id,
    type: "order_update",
    title: `Order #${order.order_no}: ${item.product_title} — ${labels[newStatus]}`,
    body:
      newStatus === "delivered"
        ? `Payout of ₹${item.seller_margin} added to your dues.`
        : reason,
    link: "/seller/orders",
    phone: sellerProf?.mobile,
  });

  await auditLog(userId, `item_${newStatus}`, "order_items", orderItemId, { reason });
  revalidatePath("/admin/orders");
  revalidatePath("/admin/delivery");
  return { ok: true };
}

/** FR-ADM-04 — record COD cash received at delivery */
export async function recordCodCash(orderId: string, amount: number) {
  const { userId } = await requireAdmin();
  const db = createAdminClient();
  await db
    .from("orders")
    .update({ cod_cash_received: amount, payment_status: "cod_collected" })
    .eq("id", orderId)
    .eq("payment_mode", "cod");
  await auditLog(userId, "cod_cash_recorded", "orders", orderId, { amount });
  revalidatePath("/admin/delivery");
  revalidatePath("/admin/payouts");
  return { ok: true };
}

/* ================= REFUNDS (FR-PAY-07) ================= */

export async function refundOrderItem(orderItemId: string, note?: string): Promise<ActionResult> {
  await requireAdmin();
  const db = createAdminClient();

  const { data: item } = await db
    .from("order_items")
    .select("id, unit_price, qty, item_status, orders!inner(id, order_no, payment_mode, payment_status)")
    .eq("id", orderItemId)
    .single();
  if (!item) return { error: "Item not found" };

  const order = item.orders as unknown as {
    id: string;
    order_no: number;
    payment_mode: string;
    payment_status: string;
  };
  const amount = Number(item.unit_price) * Number(item.qty);

  if (order.payment_mode === "online" && order.payment_status === "paid") {
    const { data: payment } = await db
      .from("payments")
      .select("id, gateway_payment_id, refund_refs")
      .eq("order_id", order.id)
      .eq("status", "captured")
      .single();
    if (!payment?.gateway_payment_id)
      return { error: "No captured payment found for this order." };

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) return { error: "Razorpay keys not configured." };

    try {
      const Razorpay = (await import("razorpay")).default;
      const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const refund = await rzp.payments.refund(payment.gateway_payment_id, {
        amount: Math.round(amount * 100),
        notes: { reason: note ?? "gharkala refund" },
      });
      const refs = Array.isArray(payment.refund_refs) ? payment.refund_refs : [];
      await db
        .from("payments")
        .update({
          refund_refs: [...refs, { id: refund.id, amount, at: new Date().toISOString() }],
          status: "partial_refund",
        })
        .eq("id", payment.id);
      await db
        .from("orders")
        .update({ payment_status: "partial_refund" })
        .eq("id", order.id);
    } catch (e) {
      console.error("razorpay refund failed", e);
      return { error: "Gateway refund failed — check Razorpay dashboard." };
    }
  }
  // COD refunds are manual UPI transfers; recording happens via status change

  return adminSetItemStatus(orderItemId, "refunded", note ?? "Refund issued");
}

/* ================= PAYOUTS (FR-ADM-04) ================= */

export async function markPayoutPaid(payoutId: string, upiReference: string) {
  const { userId } = await requireAdmin();
  if (!upiReference.trim()) return { error: "UPI reference is required." };
  const db = createAdminClient();

  const { data: payout } = await db
    .from("payouts")
    .select("id, status, amount, seller_id, seller_profiles!inner(user_id, shop_name)")
    .eq("id", payoutId)
    .single();
  if (!payout) return { error: "Payout not found" };
  if (payout.status !== "due") return { error: "Only due payouts can be marked paid." };

  await db
    .from("payouts")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      upi_reference: upiReference.trim(),
    })
    .eq("id", payoutId);

  const sp = payout.seller_profiles as unknown as { user_id: string };
  const { data: prof } = await db.from("profiles").select("mobile").eq("id", sp.user_id).single();
  await notify({
    userId: sp.user_id,
    type: "payout_paid",
    title: `💰 Payout of ₹${payout.amount} sent!`,
    body: `UPI ref: ${upiReference.trim()}`,
    link: "/seller/payouts",
    phone: prof?.mobile,
  });

  await auditLog(userId, "payout_paid", "payouts", payoutId, { upiReference });
  revalidatePath("/admin/payouts");
  return { ok: true };
}

export async function withholdPayout(payoutId: string, reason: string) {
  const { userId } = await requireAdmin();
  if (!reason.trim()) return { error: "Reason required" };
  const db = createAdminClient();
  await db
    .from("payouts")
    .update({ status: "withheld", withheld_reason: reason.trim() })
    .eq("id", payoutId)
    .eq("status", "due");
  await auditLog(userId, "payout_withheld", "payouts", payoutId, { reason });
  revalidatePath("/admin/payouts");
  return { ok: true };
}

/* ================= DISPUTES (FR-ADM-08) ================= */

export async function resolveDispute(
  disputeId: string,
  resolution: "refund_full" | "refund_partial" | "replacement" | "rejected",
  refundAmount?: number,
  note?: string
): Promise<ActionResult> {
  const { userId } = await requireAdmin();
  const db = createAdminClient();

  const { data: dispute } = await db
    .from("disputes")
    .select("id, order_item_id, customer_id")
    .eq("id", disputeId)
    .single();
  if (!dispute) return { error: "Dispute not found" };

  await db
    .from("disputes")
    .update({
      status: resolution === "rejected" ? "rejected" : "resolved",
      resolution,
      refund_amount: refundAmount ?? null,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", disputeId);

  if (resolution === "refund_full") {
    const res = await refundOrderItem(dispute.order_item_id, note ?? "Dispute refund");
    if (res.error) return res;
  }

  const { data: prof } = await db
    .from("profiles")
    .select("mobile")
    .eq("id", dispute.customer_id)
    .single();
  await notify({
    userId: dispute.customer_id,
    type: "dispute_resolved",
    title:
      resolution === "rejected"
        ? "Your issue was reviewed"
        : "Your issue has been resolved",
    body:
      resolution === "refund_full"
        ? "A full refund has been initiated."
        : resolution === "refund_partial"
          ? `A partial refund of ₹${refundAmount} has been initiated.`
          : resolution === "replacement"
            ? "A replacement will be arranged."
            : (note ?? "The claim could not be accepted."),
    link: "/orders",
    phone: prof?.mobile,
  });

  await auditLog(userId, `dispute_${resolution}`, "disputes", disputeId, { refundAmount, note });
  revalidatePath("/admin/disputes");
  return { ok: true };
}

/* ================= REVIEWS (FR-TRUST-02) ================= */

export async function hideReview(reviewId: string, hide: boolean) {
  const { userId } = await requireAdmin();
  const db = createAdminClient();
  await db
    .from("reviews")
    .update({ status: hide ? "hidden" : "visible" })
    .eq("id", reviewId);
  await auditLog(userId, hide ? "review_hidden" : "review_unhidden", "reviews", reviewId);
  revalidatePath("/admin/products");
  return { ok: true };
}

/* ================= SETTINGS (FR-ADM-05) ================= */

export async function saveSettings(input: {
  commission_default: number;
  delivery_fee: number;
  free_delivery_above: number;
  serviceable_pincodes: string;
  accept_window_hrs: number;
  cod_max_value: number;
}) {
  const { userId } = await requireAdmin();
  const pincodes = input.serviceable_pincodes
    .split(/[,\s\n]+/)
    .map((p) => p.trim())
    .filter((p) => /^\d{6}$/.test(p));
  if (!pincodes.length) return { error: "Enter at least one valid 6-digit pincode." };

  const db = createAdminClient();
  await db
    .from("settings")
    .update({
      commission_default: input.commission_default,
      delivery_fee: input.delivery_fee,
      free_delivery_above: input.free_delivery_above,
      serviceable_pincodes: pincodes,
      accept_window_hrs: input.accept_window_hrs,
      cod_max_value: input.cod_max_value,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  await auditLog(userId, "settings_updated", "settings", "1", input);
  revalidatePath("/admin/settings");
  return { ok: true };
}

/* ================= CATEGORIES (FR-CAT-02) ================= */

export async function saveCategory(input: {
  id?: string;
  name: string;
  slug: string;
  commission_override: number | null;
  active: boolean;
}) {
  const { userId } = await requireAdmin();
  if (!input.name.trim() || !input.slug.trim()) return { error: "Name and slug required" };
  const db = createAdminClient();

  if (input.id) {
    await db
      .from("categories")
      .update({
        name: input.name.trim(),
        slug: input.slug.trim(),
        commission_override: input.commission_override,
        active: input.active,
      })
      .eq("id", input.id);
  } else {
    const { error } = await db.from("categories").insert({
      name: input.name.trim(),
      slug: input.slug.trim(),
      commission_override: input.commission_override,
    });
    if (error) return { error: "Slug already exists?" };
  }
  await auditLog(userId, "category_saved", "categories", input.id ?? input.slug);
  revalidatePath("/admin/settings");
  return { ok: true };
}
