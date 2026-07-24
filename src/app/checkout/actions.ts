"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { resolveCommissionPct, computeCommission, round2 } from "@/lib/commission";
import { notify } from "@/lib/notify";

type CartLine = { productId: string; qty: number };

export type PlaceOrderInput = {
  lines: CartLine[];
  name: string;
  phone: string;
  address: string;
  area: string;
  pincode: string;
  deliveryNote?: string;
  paymentMode: "online" | "cod";
};

export type PlaceOrderResult =
  | { ok: true; orderId: string; orderNo: number; payment: null }
  | {
      ok: true;
      orderId: string;
      orderNo: number;
      payment: { razorpayOrderId: string; keyId: string; amount: number };
    }
  | { ok: false; error: string };

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const { userId, profile } = await getSession();
  if (!userId || !profile) return { ok: false, error: "Please login to place your order." };

  if (!input.lines?.length) return { ok: false, error: "Cart is empty." };
  if (!input.name.trim() || !input.address.trim())
    return { ok: false, error: "Name and address are required." };
  if (!/^\d{10}$/.test(input.phone.replace(/\D/g, "")))
    return { ok: false, error: "Enter a valid 10-digit phone number." };

  const settings = await getSettings();

  // FR-PAY-02 — Surat pincodes only
  if (!settings.serviceable_pincodes.includes(input.pincode.trim()))
    return {
      ok: false,
      error: `Sorry, we currently deliver only within Surat city. Pincode ${input.pincode} is not serviceable yet.`,
    };

  const db = createAdminClient();

  // Re-fetch authoritative product data (never trust client prices)
  const ids = input.lines.map((l) => l.productId);
  const { data: products, error: pErr } = await db
    .from("products")
    .select(
      "id, seller_id, title, photos, price, stock, status, category_id, categories(commission_override), seller_profiles!inner(id, user_id, shop_name, status, vacation_mode, commission_override)"
    )
    .in("id", ids);

  if (pErr || !products) return { ok: false, error: "Could not load products. Try again." };

  type Row = (typeof products)[number] & {
    categories: { commission_override: number | null } | null;
    seller_profiles: {
      id: string;
      user_id: string;
      shop_name: string;
      status: string;
      vacation_mode: boolean;
      commission_override: number | null;
    };
  };

  const rows = products as unknown as Row[];

  // Validate each line
  for (const line of input.lines) {
    const p = rows.find((r) => r.id === line.productId);
    if (!p || p.status !== "live")
      return { ok: false, error: "An item in your cart is no longer available." };
    if (p.seller_profiles.status !== "approved" || p.seller_profiles.vacation_mode)
      return { ok: false, error: `"${p.title}" — this shop is currently unavailable.` };
    if (line.qty < 1) return { ok: false, error: "Invalid quantity." };
    if (p.stock < line.qty)
      return { ok: false, error: `"${p.title}" has only ${p.stock} in stock.` };
  }

  // Totals + commission snapshot (FR-PAY-06)
  let subtotal = 0;
  const itemRows = input.lines.map((line) => {
    const p = rows.find((r) => r.id === line.productId)!;
    const pct = resolveCommissionPct({
      sellerOverride: p.seller_profiles.commission_override,
      categoryOverride: p.categories?.commission_override,
      globalDefault: settings.commission_default,
    });
    const { gross, commission_amt, seller_margin } = computeCommission(
      Number(p.price),
      line.qty,
      pct
    );
    subtotal += gross;
    return {
      product_id: p.id,
      seller_id: p.seller_id,
      product_title: p.title,
      product_photo: p.photos?.[0] ?? null,
      qty: line.qty,
      unit_price: Number(p.price),
      commission_pct: pct,
      commission_amt,
      seller_margin,
      seller_user_id: p.seller_profiles.user_id,
      shop_name: p.seller_profiles.shop_name,
    };
  });
  subtotal = round2(subtotal);

  // FR-PAY-05 — delivery fee
  const deliveryFee =
    subtotal >= Number(settings.free_delivery_above) ? 0 : Number(settings.delivery_fee);
  const total = round2(subtotal + deliveryFee);

  // FR-PAY-08 — COD risk controls
  if (input.paymentMode === "cod") {
    if (profile.cod_blocked)
      return { ok: false, error: "COD is unavailable for your account. Please pay online." };
    if (total > Number(settings.cod_max_value))
      return {
        ok: false,
        error: `COD is available only for orders up to ₹${settings.cod_max_value}. Please pay online.`,
      };
  }

  // Reserve stock with guarded decrements; restore on any failure
  const decremented: { id: string; qty: number }[] = [];
  for (const line of input.lines) {
    const p = rows.find((r) => r.id === line.productId)!;
    const { data: upd } = await db
      .from("products")
      .update({ stock: p.stock - line.qty })
      .eq("id", p.id)
      .gte("stock", line.qty)
      .select("id");
    if (!upd || upd.length === 0) {
      // race lost — restore what we took and abort
      for (const d of decremented) {
        const { data: cur } = await db.from("products").select("stock").eq("id", d.id).single();
        if (cur) await db.from("products").update({ stock: cur.stock + d.qty }).eq("id", d.id);
      }
      return { ok: false, error: "An item just went out of stock. Please review your cart." };
    }
    decremented.push({ id: p.id, qty: line.qty });
  }

  // Create order
  const acceptDeadline = new Date(
    Date.now() + settings.accept_window_hrs * 3600 * 1000
  ).toISOString();

  const { data: order, error: oErr } = await db
    .from("orders")
    .insert({
      customer_id: userId,
      customer_name: input.name.trim(),
      customer_phone: "+91" + input.phone.replace(/\D/g, ""),
      address: input.address.trim(),
      area: input.area.trim() || null,
      pincode: input.pincode.trim(),
      delivery_note: input.deliveryNote?.trim() || null,
      payment_mode: input.paymentMode,
      payment_status: input.paymentMode === "cod" ? "cod_pending" : "pending",
      delivery_fee: deliveryFee,
      subtotal,
      total,
      status: "placed",
    })
    .select("id, order_no")
    .single();

  if (oErr || !order) {
    for (const d of decremented) {
      const { data: cur } = await db.from("products").select("stock").eq("id", d.id).single();
      if (cur) await db.from("products").update({ stock: cur.stock + d.qty }).eq("id", d.id);
    }
    return { ok: false, error: "Could not create order. Please try again." };
  }

  await db.from("order_items").insert(
    itemRows.map((r) => ({
      order_id: order.id,
      product_id: r.product_id,
      seller_id: r.seller_id,
      product_title: r.product_title,
      product_photo: r.product_photo,
      qty: r.qty,
      unit_price: r.unit_price,
      commission_pct: r.commission_pct,
      commission_amt: r.commission_amt,
      seller_margin: r.seller_margin,
      accept_deadline: acceptDeadline,
    }))
  );

  // Online payment → create Razorpay order (order confirmed only on capture, FR-PAY-03)
  if (input.paymentMode === "online") {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret)
      return {
        ok: false,
        error: "Online payment is not configured yet. Please choose Cash on Delivery.",
      };
    try {
      const Razorpay = (await import("razorpay")).default;
      const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const rzpOrder = await rzp.orders.create({
        amount: Math.round(total * 100), // paise
        currency: "INR",
        receipt: `order_${order.order_no}`,
      });
      await db.from("payments").insert({
        order_id: order.id,
        gateway_order_id: rzpOrder.id,
        amount: total,
        status: "created",
      });
      return {
        ok: true,
        orderId: order.id,
        orderNo: order.order_no,
        payment: { razorpayOrderId: rzpOrder.id, keyId, amount: Math.round(total * 100) },
      };
    } catch (e) {
      console.error("razorpay order create failed", e);
      return { ok: false, error: "Payment gateway error. Try COD or retry later." };
    }
  }

  // COD → confirmed immediately (FR-PAY-04); notify sellers now
  await db.from("orders").update({ status: "confirmed" }).eq("id", order.id);
  await notifySellersOfOrder(order.id, order.order_no, itemRows);

  return { ok: true, orderId: order.id, orderNo: order.order_no, payment: null };
}

/** FR-ORD-02 / 3.3 — notify each seller of their new items */
export async function notifySellersOfOrder(
  orderId: string,
  orderNo: number,
  itemRows: { seller_user_id: string; shop_name: string; product_title: string; qty: number }[]
) {
  const db = createAdminClient();
  const bySeller = new Map<string, typeof itemRows>();
  for (const r of itemRows) {
    const arr = bySeller.get(r.seller_user_id) ?? [];
    arr.push(r);
    bySeller.set(r.seller_user_id, arr);
  }
  for (const [sellerUserId, items] of bySeller) {
    const { data: sellerProfile } = await db
      .from("profiles")
      .select("mobile")
      .eq("id", sellerUserId)
      .single();
    await notify({
      userId: sellerUserId,
      type: "new_order",
      title: `New order #${orderNo}!`,
      body: items.map((i) => `${i.product_title} × ${i.qty}`).join(", "),
      link: "/seller/orders",
      phone: sellerProfile?.mobile,
    });
  }
}
