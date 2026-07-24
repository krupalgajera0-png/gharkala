# gharkala 🧡

**Curated marketplace for homemade (non-food) products — Surat, Gujarat.**
Built from `SRS v1.0` — sellers list products, Admin approves everything,
platform earns commission per sale, delivery within Surat, Razorpay + COD.

Stack: **Next.js 16 (App Router) · Supabase (Postgres/Auth/Storage) · Razorpay · Tailwind 4 · Vercel**

---

## 1. One-time setup (~20 minutes)

### a) Create the Supabase project
1. Go to [supabase.com](https://supabase.com) → **New project** (free tier is fine).
2. Open **SQL Editor** → paste the whole of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) → **Run**.
3. Paste [`supabase/seed.sql`](supabase/seed.sql) → **Run** (adds the 7 categories).
4. Go to **Project Settings → API** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (⚠️ never expose publicly)

### b) Enable phone OTP login
1. Supabase → **Authentication → Providers → Phone** → enable.
2. **For development (free, no SMS provider needed):**
   Authentication → Providers → Phone → **Test phone numbers** — add e.g.
   `+919999999999` with OTP `123456`. Log in with that number/OTP.
3. **For production:** connect an SMS provider (Twilio/MSG91/Textlocal) in the
   same screen so real OTPs are sent.

### c) Configure the app
```bash
cp .env.example .env.local
# fill in the three Supabase values (Razorpay/notif keys can wait)
```

### d) Run it
```bash
npm install
npm run dev
```
Open http://localhost:3000

### e) Make yourself Admin
1. Log in once on the site with your mobile number.
2. Supabase → SQL Editor:
```sql
update public.profiles set is_admin = true where mobile = '+91XXXXXXXXXX';
```
3. Refresh the site — the **Admin** link appears in the header.

---

## 2. What's implemented (Phase 1 — all M requirements)

| Module | Status |
|---|---|
| Phone-OTP login, Customer/Seller/Admin roles (FR-AUTH-01/02) | ✅ |
| Public catalog, search/filter/sort, categories (FR-CAT-01…04) | ✅ |
| Product page with Verified Homemade badge, seller shop page (FR-CAT-03, FR-TRUST-04) | ✅ |
| Multi-seller cart → per-seller sub-items (FR-PAY-01) | ✅ |
| Checkout: Surat-pincode validation, delivery fee + free threshold (FR-PAY-02/05) | ✅ |
| Razorpay online payment with signature verification (FR-PAY-03) | ✅ |
| COD with max-value + blocked-customer controls (FR-PAY-04/08) | ✅ |
| Commission engine: global / category / seller rates, snapshotted per item (FR-PAY-06) | ✅ |
| Order lifecycle Placed→Accepted→Ready→Out for delivery→Delivered (FR-ORD-01) | ✅ |
| Seller apply → Admin approval queue (FR-SELL-01/02, FR-ADM-01) | ✅ |
| Seller dashboard: products, orders (accept/reject/ready), earnings (FR-SELL-03…07) | ✅ |
| Price/photo edits send product back to review; stock edits don't (FR-SELL-05) | ✅ |
| Vacation mode (FR-SELL-08) | ✅ |
| Auto-cancel of unaccepted orders + abandoned online payments (FR-ORD-05) | ✅ |
| Admin: dashboard, approval queues, order mgmt, delivery board by area, COD cash recording + reconciliation, payout queue (paid with UPI ref / withheld), settings, categories (FR-ADM-01…06) | ✅ |
| Refunds via Razorpay API + payout reversal (FR-PAY-07, 3.5) | ✅ |
| Disputes: raise within 48h, admin resolves (refund/replacement/reject) (FR-ADM-08) | ✅ |
| Verified-purchase reviews, hide abusive reviews, live rating averages (FR-TRUST-01/02) | ✅ |
| In-app notifications + WhatsApp/SMS stub (FR-NOTIF-01) | ✅ (stub) |
| Admin audit log (FR-AUTH-05) | ✅ |
| Image compression on upload (NFR Performance) | ✅ |
| RLS security, private seller addresses (NFR Privacy/Security) | ✅ |
| Terms & Privacy placeholder pages (NFR Compliance) | ✅ (drafts) |

### Not yet done (needs your accounts / Phase 1.5+)
- **WhatsApp/SMS sending** — stubbed in [`src/lib/notify.ts`](src/lib/notify.ts); plug in Interakt/Gupshup/MSG91 there.
- **Gujarati UI** — schema has `title_gu`/`name_gu` columns ready; UI is English-only per your decision.
- Occasion collections, delivery slots, CSV reports, seller analytics, broadcast announcements (S/C items).
- Admin password+OTP double auth (currently OTP like everyone; audit log is in place).

---

## 3. Going live

1. **Razorpay**: create account → KYC → get **Test** keys first → put in `.env.local` → test a payment → switch to Live keys.
2. **Deploy**: push to GitHub → import in [Vercel](https://vercel.com) → add all env vars → deploy. `vercel.json` already schedules the auto-cancel cron every 15 min (set `CRON_SECRET`).
3. **Domain**: buy (~₹800/yr) and add in Vercel.
4. **SMS OTP provider** in Supabase for real logins.
5. Replace the Terms/Privacy drafts with lawyer-reviewed text.

## 4. Key files

```
supabase/migrations/0001_init.sql   full schema + RLS + triggers
supabase/seed.sql                   categories + make-yourself-admin snippet
src/lib/commission.ts               commission resolution + money math
src/lib/notify.ts                   notifications (WhatsApp/SMS goes here)
src/app/checkout/actions.ts         order placement engine
src/app/admin/actions.ts            lifecycle, payouts, refunds, disputes
src/app/api/cron/auto-cancel/       FR-ORD-05 background job
```
