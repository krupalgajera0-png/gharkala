import { createAdminClient } from "@/lib/supabase/admin";

/**
 * FR-NOTIF-01 — notification dispatcher.
 * Always writes an in-app notification. WhatsApp/SMS delivery is behind
 * one function: plug in Interakt / Gupshup / MSG91 here when you have an
 * account — nothing else in the codebase needs to change.
 */
export async function notify(opts: {
  userId: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
  phone?: string | null; // for future WhatsApp/SMS
}) {
  const db = createAdminClient();
  await db.from("notifications").insert({
    user_id: opts.userId,
    type: opts.type,
    title: opts.title,
    body: opts.body ?? null,
    link: opts.link ?? null,
  });

  await sendWhatsAppOrSMS(opts.phone, `${opts.title}${opts.body ? " — " + opts.body : ""}`);
}

async function sendWhatsAppOrSMS(phone: string | null | undefined, message: string) {
  if (!phone) return;
  const provider = process.env.NOTIF_PROVIDER; // e.g. "msg91" | "interakt"
  if (!provider) {
    // Stub mode: log only. Wire your provider here (FR-NOTIF-01).
    console.log(`[notify:stub] to=${phone} msg=${message}`);
    return;
  }
  // TODO(Phase 1 launch): implement provider API call using
  // NOTIF_PROVIDER, NOTIF_API_KEY env vars.
}
