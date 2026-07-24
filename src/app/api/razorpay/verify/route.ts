import { NextResponse } from "next/server";
import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifySellersOfOrder } from "@/app/checkout/actions";

/**
 * FR-PAY-03 — verify Razorpay payment signature, mark order paid,
 * confirm order and notify sellers.
 */
export async function POST(req: Request) {
  const body = await req.json();
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    orderId,
  } = body ?? {};

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !orderId)
    return NextResponse.json({ error: "missing fields" }, { status: 400 });

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret)
    return NextResponse.json({ error: "gateway not configured" }, { status: 500 });

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expected !== razorpay_signature)
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });

  const db = createAdminClient();

  // The payment row must match this order (prevents cross-order replay)
  const { data: payment } = await db
    .from("payments")
    .select("id, order_id")
    .eq("gateway_order_id", razorpay_order_id)
    .eq("order_id", orderId)
    .single();
  if (!payment)
    return NextResponse.json({ error: "payment record not found" }, { status: 400 });

  await db
    .from("payments")
    .update({ gateway_payment_id: razorpay_payment_id, status: "captured" })
    .eq("id", payment.id);

  await db
    .from("orders")
    .update({ payment_status: "paid", status: "confirmed" })
    .eq("id", orderId);

  // Notify sellers now that payment is captured
  const { data: order } = await db
    .from("orders")
    .select("order_no")
    .eq("id", orderId)
    .single();
  const { data: items } = await db
    .from("order_items")
    .select("product_title, qty, seller_profiles!inner(user_id, shop_name)")
    .eq("order_id", orderId);

  if (order && items) {
    await notifySellersOfOrder(
      orderId,
      order.order_no,
      items.map((i) => {
        const sp = i.seller_profiles as unknown as { user_id: string; shop_name: string };
        return {
          seller_user_id: sp.user_id,
          shop_name: sp.shop_name,
          product_title: i.product_title,
          qty: i.qty,
        };
      })
    );
  }

  return NextResponse.json({ ok: true });
}
