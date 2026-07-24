"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser, requireSeller } from "@/lib/auth";
import { notify } from "@/lib/notify";

/** FR-SELL-01 — seller application */
export async function applyAsSeller(input: {
  name: string;
  shopName: string;
  bio: string;
  area: string;
  address: string;
  categoryInterest: string;
  photoUrl?: string;
  samplePhotos?: string[];
}) {
  const { userId, profile } = await requireUser();
  const db = createAdminClient();

  const { data: existing } = await db
    .from("seller_profiles")
    .select("id, status")
    .eq("user_id", userId)
    .single();
  if (existing) return { error: "You already have a seller application." };

  if (!input.shopName.trim() || !input.area.trim() || !input.address.trim())
    return { error: "Shop name, area and address are required." };

  const { error } = await db.from("seller_profiles").insert({
    user_id: userId,
    shop_name: input.shopName.trim(),
    bio: input.bio.trim() || null,
    area: input.area.trim(),
    address: input.address.trim(),
    category_interest: input.categoryInterest || null,
    photo_url: input.photoUrl || null,
    sample_photos: input.samplePhotos ?? [],
    status: "pending",
  });
  if (error) return { error: "Could not submit application. Try again." };

  if (input.name.trim() && !profile.name)
    await db.from("profiles").update({ name: input.name.trim() }).eq("id", userId);

  // Alert admins (FR-ADM-01 queue)
  const { data: admins } = await db.from("profiles").select("id, mobile").eq("is_admin", true);
  for (const a of admins ?? []) {
    await notify({
      userId: a.id,
      type: "seller_application",
      title: "New seller application",
      body: `${input.shopName} (${input.area})`,
      link: "/admin/sellers",
      phone: a.mobile,
    });
  }

  revalidatePath("/seller");
  return { ok: true };
}

/** FR-SELL-04/05 — create or update product */
export async function saveProduct(input: {
  id?: string;
  title: string;
  description: string;
  categoryId: string;
  photos: string[];
  price: number;
  stock: number;
  prepDays: number;
}) {
  const { seller } = await requireSeller();
  if (seller.status !== "approved")
    return { error: "Your seller account is not approved yet." };

  if (!input.title.trim()) return { error: "Title is required." };
  if (!input.photos.length || input.photos.length > 6)
    return { error: "Add 1–6 photos." };
  if (input.price <= 0) return { error: "Price must be greater than 0." };
  if (input.stock < 0 || input.prepDays < 0) return { error: "Invalid stock/days." };

  const db = createAdminClient();

  if (input.id) {
    const { data: existing } = await db
      .from("products")
      .select("id, seller_id, price, photos, status")
      .eq("id", input.id)
      .single();
    if (!existing || existing.seller_id !== seller.id)
      return { error: "Product not found." };

    // FR-SELL-05: price/photo changes send live product back to review
    const priceChanged = Number(existing.price) !== Number(input.price);
    const photosChanged =
      JSON.stringify(existing.photos) !== JSON.stringify(input.photos);
    const needsReview =
      existing.status === "live" && (priceChanged || photosChanged);

    const { error } = await db
      .from("products")
      .update({
        title: input.title.trim(),
        description: input.description.trim(),
        category_id: input.categoryId || null,
        photos: input.photos,
        price: input.price,
        stock: input.stock,
        prep_days: input.prepDays,
        ...(needsReview ? { status: "pending", rejection_reason: null } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id);
    if (error) return { error: "Could not save. Try again." };

    revalidatePath("/seller/products");
    return { ok: true, backToReview: needsReview };
  }

  const { error } = await db.from("products").insert({
    seller_id: seller.id,
    title: input.title.trim(),
    description: input.description.trim(),
    category_id: input.categoryId || null,
    photos: input.photos,
    price: input.price,
    stock: input.stock,
    prep_days: input.prepDays,
    status: "pending",
  });
  if (error) return { error: "Could not create product. Try again." };

  revalidatePath("/seller/products");
  return { ok: true, backToReview: false };
}

/** stock-only update — no re-approval needed (FR-SELL-05) */
export async function updateStock(productId: string, stock: number) {
  const { seller } = await requireSeller();
  if (stock < 0) return { error: "Invalid stock" };
  const db = createAdminClient();
  await db
    .from("products")
    .update({ stock })
    .eq("id", productId)
    .eq("seller_id", seller.id);
  revalidatePath("/seller/products");
  return { ok: true };
}

/** FR-SELL-06 — accept order item */
export async function acceptOrderItem(orderItemId: string) {
  const { seller } = await requireSeller();
  const db = createAdminClient();

  const { data: item } = await db
    .from("order_items")
    .select("id, seller_id, item_status, product_title, orders!inner(id, order_no, customer_id, customer_phone)")
    .eq("id", orderItemId)
    .single();
  if (!item || item.seller_id !== seller.id) return { error: "Not found" };
  if (item.item_status !== "placed") return { error: "Already handled" };

  await db
    .from("order_items")
    .update({ item_status: "accepted", accepted_at: new Date().toISOString() })
    .eq("id", orderItemId);

  const order = item.orders as unknown as {
    id: string;
    order_no: number;
    customer_id: string;
    customer_phone: string;
  };
  await notify({
    userId: order.customer_id,
    type: "order_accepted",
    title: `Order #${order.order_no} accepted ✓`,
    body: `${item.product_title} is being prepared by ${seller.shop_name}.`,
    link: `/orders/${order.id}`,
    phone: order.customer_phone,
  });

  revalidatePath("/seller/orders");
  return { ok: true };
}

/** FR-SELL-06 — reject with reason; restores stock; refund alert if online */
export async function rejectOrderItem(orderItemId: string, reason: string) {
  const { seller } = await requireSeller();
  if (!reason.trim()) return { error: "Please give a reason." };
  const db = createAdminClient();

  const { data: item } = await db
    .from("order_items")
    .select("id, seller_id, item_status, qty, product_id, product_title, orders!inner(id, order_no, customer_id, customer_phone, payment_mode, payment_status)")
    .eq("id", orderItemId)
    .single();
  if (!item || item.seller_id !== seller.id) return { error: "Not found" };
  if (item.item_status !== "placed") return { error: "Already handled" };

  await db
    .from("order_items")
    .update({
      item_status: "rejected",
      reject_reason: reason.trim(),
      cancelled_at: new Date().toISOString(),
    })
    .eq("id", orderItemId);

  // restore stock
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

  const order = item.orders as unknown as {
    id: string;
    order_no: number;
    customer_id: string;
    customer_phone: string;
    payment_mode: string;
    payment_status: string;
  };

  await notify({
    userId: order.customer_id,
    type: "order_rejected",
    title: `Item unavailable in order #${order.order_no}`,
    body: `${item.product_title}: ${reason.trim()}${order.payment_mode === "online" && order.payment_status === "paid" ? " — refund will be processed." : ""}`,
    link: `/orders/${order.id}`,
    phone: order.customer_phone,
  });

  // If paid online, put it on Admin's radar for refund
  if (order.payment_mode === "online" && order.payment_status === "paid") {
    const { data: admins } = await db.from("profiles").select("id, mobile").eq("is_admin", true);
    for (const a of admins ?? []) {
      await notify({
        userId: a.id,
        type: "refund_needed",
        title: `Refund needed — order #${order.order_no}`,
        body: `${item.product_title} rejected by ${seller.shop_name}`,
        link: "/admin/orders",
        phone: a.mobile,
      });
    }
  }

  revalidatePath("/seller/orders");
  return { ok: true };
}

/** FR-SELL-06 — mark ready for pickup */
export async function markReady(orderItemId: string) {
  const { seller } = await requireSeller();
  const db = createAdminClient();

  const { data: item } = await db
    .from("order_items")
    .select("id, seller_id, item_status, product_title, orders!inner(id, order_no, customer_id, customer_phone)")
    .eq("id", orderItemId)
    .single();
  if (!item || item.seller_id !== seller.id) return { error: "Not found" };
  if (item.item_status !== "accepted") return { error: "Item must be accepted first" };

  await db
    .from("order_items")
    .update({ item_status: "ready", ready_at: new Date().toISOString() })
    .eq("id", orderItemId);

  const order = item.orders as unknown as {
    id: string;
    order_no: number;
    customer_id: string;
    customer_phone: string;
  };
  await notify({
    userId: order.customer_id,
    type: "order_ready",
    title: `Order #${order.order_no}: item ready 📦`,
    body: `${item.product_title} is ready — delivery will be arranged.`,
    link: `/orders/${order.id}`,
    phone: order.customer_phone,
  });

  // Tell admins to arrange pickup (FR-ORD-04)
  const { data: admins } = await db.from("profiles").select("id, mobile").eq("is_admin", true);
  for (const a of admins ?? []) {
    await notify({
      userId: a.id,
      type: "pickup_ready",
      title: `Pickup ready — order #${order.order_no}`,
      body: `${item.product_title} at ${seller.shop_name} (${seller.area})`,
      link: "/admin/delivery",
      phone: a.mobile,
    });
  }

  revalidatePath("/seller/orders");
  return { ok: true };
}

/** FR-SELL-07 — save UPI ID */
export async function saveUpiId(upiId: string) {
  const { seller } = await requireSeller();
  if (!/^[\w.\-]{2,}@[\w]{2,}$/.test(upiId.trim()))
    return { error: "Enter a valid UPI ID (e.g., name@upi)" };
  const db = createAdminClient();
  await db
    .from("seller_profiles")
    .update({ upi_id: upiId.trim() })
    .eq("id", seller.id);
  revalidatePath("/seller/payouts");
  return { ok: true };
}

/** FR-SELL-08 — vacation mode toggle */
export async function setVacationMode(on: boolean) {
  const { seller } = await requireSeller();
  const db = createAdminClient();
  await db
    .from("seller_profiles")
    .update({ vacation_mode: on })
    .eq("id", seller.id);
  revalidatePath("/seller");
  return { ok: true };
}
