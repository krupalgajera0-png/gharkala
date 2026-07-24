"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notify";

/** FR-ORD-03 — customer may cancel an item only before seller accepts */
export async function cancelOrderItem(orderItemId: string) {
  const { userId } = await requireUser();
  const db = createAdminClient();

  const { data: item } = await db
    .from("order_items")
    .select("id, item_status, product_id, qty, order_id, orders!inner(customer_id, payment_mode, payment_status)")
    .eq("id", orderItemId)
    .single();

  if (!item) return { error: "Item not found" };
  const order = item.orders as unknown as {
    customer_id: string;
    payment_mode: string;
    payment_status: string;
  };
  if (order.customer_id !== userId) return { error: "Not your order" };
  if (item.item_status !== "placed")
    return { error: "Seller already accepted — contact support to cancel." };

  await db
    .from("order_items")
    .update({ item_status: "cancelled", cancelled_at: new Date().toISOString() })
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

  revalidatePath("/orders");
  return { ok: true };
}

/** FR-TRUST-01 — review only for own delivered items, once */
export async function submitReview(input: {
  orderItemId: string;
  stars: number;
  text?: string;
}) {
  const { userId } = await requireUser();
  if (input.stars < 1 || input.stars > 5) return { error: "Invalid rating" };
  const db = createAdminClient();

  const { data: item } = await db
    .from("order_items")
    .select("id, product_id, item_status, orders!inner(customer_id)")
    .eq("id", input.orderItemId)
    .single();

  if (!item) return { error: "Item not found" };
  if ((item.orders as unknown as { customer_id: string }).customer_id !== userId)
    return { error: "Not your order" };
  if (item.item_status !== "delivered")
    return { error: "You can review only after delivery." };

  const { error } = await db.from("reviews").insert({
    order_item_id: item.id,
    product_id: item.product_id,
    customer_id: userId,
    stars: input.stars,
    text: input.text?.trim() || null,
  });
  if (error) return { error: "You have already reviewed this item." };

  revalidatePath("/orders");
  return { ok: true };
}

/** 3.5 — raise an issue within 48h of delivery */
export async function raiseDispute(input: {
  orderItemId: string;
  type: "damaged" | "wrong_item" | "quality" | "other";
  description: string;
}) {
  const { userId, profile } = await requireUser();
  const db = createAdminClient();

  const { data: item } = await db
    .from("order_items")
    .select("id, item_status, delivered_at, product_title, orders!inner(customer_id, order_no)")
    .eq("id", input.orderItemId)
    .single();

  if (!item) return { error: "Item not found" };
  const order = item.orders as unknown as { customer_id: string; order_no: number };
  if (order.customer_id !== userId) return { error: "Not your order" };
  if (item.item_status !== "delivered") return { error: "Item is not delivered yet." };
  if (
    item.delivered_at &&
    Date.now() - new Date(item.delivered_at).getTime() > 48 * 3600 * 1000
  )
    return { error: "Issues can be raised only within 48 hours of delivery." };
  if (!input.description.trim()) return { error: "Please describe the issue." };

  const { error } = await db.from("disputes").insert({
    order_item_id: item.id,
    customer_id: userId,
    type: input.type,
    description: input.description.trim(),
  });
  if (error) return { error: "Could not submit. Try again." };

  // Alert admins
  const { data: admins } = await db.from("profiles").select("id, mobile").eq("is_admin", true);
  for (const a of admins ?? []) {
    await notify({
      userId: a.id,
      type: "dispute",
      title: `⚠️ Issue raised on order #${order.order_no}`,
      body: `${item.product_title}: ${input.type}`,
      link: "/admin/disputes",
      phone: a.mobile,
    });
  }

  revalidatePath("/orders");
  return { ok: true };
}
