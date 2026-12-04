# MFX: Media & Campaign Exchange

A marketplace where advertisers book media from verified South African media owners (billboards, digital screens, radio, TV, print, transit and online), or post a campaign brief and let owners compete for it.

**Stack:** Next.js 15 (App Router, server actions) · Supabase (Postgres, Auth, Storage) · Tailwind CSS 4
**Database:** Supabase project `AdBoard` (ref `wigtptdocanlgkjwuyhx`). Schema is already applied.

---

## What's in version 1

| Who | Can do |
|---|---|
| **Advertisers** | Browse and filter all media · request bookings with dates and quantities · post campaign briefs · compare, shortlist, decline or accept proposals · message owners · cancel bookings |
| **Media owners** | Company profile · upload verification documents · add listings with photos and specs · accept or decline booking requests · see their payout on every booking · pitch for open briefs · message advertisers |
| **MFX admin** | Verify or send back media owners (opens their private documents) · approve or reject listings before they go live · see every booking with commission and payout · set the commission rate |

### How the business rules are enforced (in the database, not just the UI)
- **Hidden fee.** Owners list one all-in price. MFX's commission is deducted from it and stored in `booking_financials`, which only the owner and admins can read. Buyers can't query the commission rate at all.
- **No bypassing MFX.** Phone numbers and email addresses are automatically replaced with `[contact hidden]` in messages, booking notes, proposals and briefs. Profiles (phone, email) are only visible to the user and to MFX.
- **Verified supply.** Owners can't verify themselves. Listings can't go live until an admin approves them. Changing the price, title or type of a live listing sends it back for review. Only verified owners can see and pitch for briefs.
- **Tamper-proof money.** Nobody can insert or edit bookings, proposals or financials directly. Every change goes through workflow functions (`request_booking`, `respond_booking`, `submit_proposal`, `set_proposal_status`…) that check who's acting.

---

## Run it locally

```bash
npm install
cp .env.example .env.local     # values below
npm run dev                    # http://localhost:3000
```

`.env.local` for the current project:
```
NEXT_PUBLIC_SUPABASE_URL=https://wigtptdocanlgkjwuyhx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_hqKvvvDXs9mvApeMhDuBPQ_PCGZVerr
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```
(The publishable key is safe in the browser. All data access is protected by row level security.)

## Demo accounts

The demo password is shared privately. Don't commit it to this repository.

| Email | Role |
|---|---|
| `admin@mfx-demo.test` | MFX admin |
| `buyer@mfx-demo.test` | Advertiser: Kasi Fresh Foods (has bookings and briefs) |
| `owner1@mfx-demo.test` | Verified owner: Highveld Outdoor Media (billboards, screens) |
| `owner2@mfx-demo.test` | Verified owner: Jozi Wave Radio |
| `owner3@mfx-demo.test` | Verified owner: Coastline Print Group |
| `owner4@mfx-demo.test` | Owner awaiting verification: RankRoute Transit (has a listing in the review queue) |

**Before launch:** run `supabase/scripts/remove-demo-data.sql` in the Supabase SQL Editor.

## Go live (about 30 minutes)

1. **Push the code to GitHub** (a private repo).
2. **Deploy on Vercel** (free tier is fine to start): *Add New → Project → import the repo*. Add the three environment variables above, with `NEXT_PUBLIC_SITE_URL` set to your real domain, then deploy.
3. **Point your domain** (e.g. `mfx.co.za`) at Vercel under *Project → Settings → Domains*.
4. **In Supabase → Authentication → URL Configuration:** set *Site URL* to your domain and add `https://YOUR-DOMAIN/auth/callback` to *Redirect URLs*.
5. **Make yourself admin:** sign up on the live site, then run `supabase/scripts/make-admin.sql`.
6. **Email:** Supabase's built-in email sender is rate-limited. Before real traffic, add your own SMTP (e.g. Microsoft 365, Resend or SendGrid) under *Authentication → Emails → SMTP*, and brand the confirmation email.
7. **Recommended:** upgrade the Supabase project to Pro (no auto-pausing on inactivity, daily backups, leaked-password protection).

## Project layout

```
app/
  page.tsx, marketplace/, listings/[id]/   public site + booking
  (auth)/login, (auth)/signup, auth/callback
  dashboard/                                advertiser: bookings, briefs
  owner/                                    media owner: profile, listings, bookings, briefs
  admin/                                    MFX back office
  bookings/[id], proposals/[id]             shared pages with messaging
components/                                 UI pieces
lib/                                        Supabase client, auth helpers, formatting
supabase/migrations/                        full database schema (already applied)
supabase/scripts/                           make-admin, remove-demo-data
```

## Phase 2 (not built yet)

- **Payments and payouts:** PayFast, Peach Payments or Paystack checkout on acceptance, then automatic owner payouts minus commission. Needs a merchant account.
- **Email and WhatsApp notifications** for new requests, proposals and messages.
- **Government procurement mode:** buyer organisations with approvers, purchase-order numbers, CSD/B-BBEE documents on owner profiles, and an exportable audit trail.
- **Availability calendars** per listing, plus map search.
- **Proof of flighting:** owners upload photos or affidavits, and buyers sign off before payout.
- **Move to the Microsoft stack** (Azure SQL, Entra ID, App Service) and list on Microsoft Marketplace. The business rules live in SQL functions and policies, so they port across.
