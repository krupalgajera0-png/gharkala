import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notify } from "@/lib/notify";

/**
 * FR-ORD-05 — items not accepted within the window auto-cancel;
 * stock restored, admin alerted, online payments flagged for refund.
 * Also cancels online orders left unpaid for over 30 minutes.
 *
 * Call every 15 min: Vercel Cron (vercel.json) or any scheduler hitting
 * GET /api/cron/auto-cancel with header  Authorization: Bearer $CRON_SECRET
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`)
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = createAdminClient();
  const now = new Date().toISOString();
  let cancelledItems = 0;
  let cancelledUnpaid = 0;

  /* ---- 1. Expired seller-acceptance windows ---- */
  const { data: expired } = await db
    .from("order_items")
    .select("id, qty, product_id, product_title, seller_id, orders!inner(id, order_no, status, customer_id, customer_phone, payment_mode, payment_status)")
    .eq("item_status", "placed")
    .lt("accept_deadline", now);

  for (const item of expired ?? []) {
    const order = item.orders as unknown as {
      id: string;
      order_no: number;
      status: string;
      customer_id: string;
      customer_phone: string;
      payment_mode: string;
      payment_status: string;
    };
    // skip unconfirmed online orders — handled in step 2
    if (order.payment_mode === "online" && order.payment_status !== "paid") continue;

    await db
      .from("order_items")
      .update({
        item_status: "cancelled",
        reject_reason: "Auto-cancelled — seller did not respond in time",
        cancelled_at: now,
      })
      .eq("id", item.id);
    cancelledItems++;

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

    await notify({
      userId: order.customer_id,
      type: "order_autocancel",
      title: `Order #${order.order_no}: ${item.product_title} cancelled`,
      body:
        order.payment_mode === "online" && order.payment_status === "paid"
          ? "The seller could not confirm in time. Your refund will be processed."
          : "The seller could not confirm in time.",
      link: `/orders/${order.id}`,
      phone: order.customer_phone,
    });

    // Alert admin (refund needed for paid orders)
    const { data: admins } = await db.from("profiles").select("id, mobile").eq("is_admin", true);
    for (const a of admins ?? []) {
      await notify({
        userId: a.id,
        type: "autocancel_alert",
        title: `Auto-cancelled: order #${order.order_no}`,
        body:
          order.payment_mode === "online" && order.payment_status === "paid"
            ? `⚠️ REFUND NEEDED — ${item.product_title}`
            : item.product_title,
        link: "/admin/orders",
        phone: a.mobile,
      });
    }
  }

  /* ---- 2. Online orders never paid (abandoned checkout > 30 min) ---- */
  const cutoff = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  const { data: unpaid } = await db
    .from("orders")
    .select("id, order_items(id, product_id, qty, item_status)")
    .eq("payment_mode", "online")
    .eq("payment_status", "pending")
    .eq("status", "placed")
    .lt("created_at", cutoff);

  for (const order of unpaid ?? []) {
    await db.from("orders").update({ status: "cancelled" }).eq("id", order.id);
    for (const item of order.order_items ?? []) {
      if (item.item_status !== "placed") continue;
      await db
        .from("order_items")
        .update({ item_status: "cancelled", reject_reason: "Payment not completed", cancelled_at: now })
        .eq("id", item.id);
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
    cancelledUnpaid++;
  }

  return NextResponse.json({ ok: true, cancelledItems, cancelledUnpaid });
}
