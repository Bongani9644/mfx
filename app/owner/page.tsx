import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { date, money } from "@/lib/format";
import { Flash, PageHead, Stat, Status, one, type SP } from "@/components/ui";
import type { Booking } from "@/lib/types";

export const metadata = { title: "Owner overview" };

export default async function OwnerHome({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { supabase, owner, profile } = await requireOwner();

  const [{ data: listings }, { data: bookings }, { data: fin }, { count: openBriefs }] = await Promise.all([
    supabase.from("listings").select("id, status").eq("owner_id", owner.id),
    supabase.from("bookings").select("*, listings(id, title, media_type, price_unit, city)").eq("owner_id", owner.id).order("created_at", { ascending: false }).limit(6),
    supabase.from("booking_financials").select("owner_payout, bookings!inner(owner_id, status)").eq("bookings.owner_id", owner.id),
    supabase.from("campaign_briefs").select("id", { count: "exact", head: true }).eq("status", "open"),
  ]);

  const live = (listings ?? []).filter((l) => l.status === "published").length;
  const pendingReq = (bookings ?? []).filter((b) => b.status === "requested").length;
  const earned = (fin ?? [])
    .filter((f) => ["accepted", "completed"].includes((f.bookings as unknown as { status: string }).status))
    .reduce((s, f) => s + Number(f.owner_payout), 0);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHead eyebrow={owner.company_name} title={`Hi ${profile.full_name.split(" ")[0] || "there"}`} sub="Here's what's happening with your media on MFX." />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />

      {owner.verification_status !== "verified" && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink p-6 text-paper">
          <div>
            <p className="font-display text-lg font-bold">
              {owner.verification_status === "pending" ? "Verification in progress" : owner.verification_status === "rejected" ? "Verification needs attention" : "Get verified to go live"}
            </p>
            <p className="text-sm text-paper/70">
              {owner.verification_status === "pending"
                ? "MFX is reviewing your documents. You can keep preparing listings in the meantime."
                : "Verified owners get the MFX badge, can publish listings and can pitch for campaign briefs."}
            </p>
          </div>
          <Link href="/owner/profile" className="btn-primary">{owner.verification_status === "pending" ? "View profile" : "Complete verification"}</Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Live listings" value={live} hint={`${listings?.length ?? 0} total`} />
        <Stat label="Requests waiting" value={pendingReq} hint="Booking requests to answer" />
        <Stat label="Open briefs" value={openBriefs ?? 0} hint="Campaigns you can pitch for" />
        <Stat label="Confirmed payouts" value={money(earned)} hint="Accepted + completed, after MFX fee" />
      </div>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-2xl font-bold">Recent bookings</h2>
        <Link href="/owner/bookings" className="text-sm font-semibold text-signal">All bookings →</Link>
      </div>
      <div className="card mt-4 divide-y divide-line">
        {(bookings as Booking[] | null)?.length ? (
          (bookings as Booking[]).map((b) => (
            <Link key={b.id} href={`/bookings/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-paper">
              <div>
                <p className="font-semibold">{b.listings?.title ?? "Campaign brief award"}</p>
                <p className="text-xs text-muted">{b.reference} · {date(b.start_date)} – {date(b.end_date)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display font-bold">{money(b.total_price)}</span>
                <Status s={b.status} />
              </div>
            </Link>
          ))
        ) : (
          <p className="px-5 py-8 text-center text-sm text-muted">No bookings yet. Once your listings are live, requests will show up here.</p>
        )}
      </div>
    </div>
  );
}
