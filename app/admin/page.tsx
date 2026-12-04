import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { money } from "@/lib/format";
import { PageHead, Stat } from "@/components/ui";

export const metadata = { title: "MFX admin" };

export default async function AdminHome() {
  const { supabase } = await requireRole("admin");
  const c = (t: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const q = supabase.from(t).select("*", { count: "exact", head: true });
    return f ? f(q) : q;
  };
  const [owners, pendingOwners, live, pendingListings, buyers, openBriefs, fin] = await Promise.all([
    c("media_owners"),
    c("media_owners", (q) => q.eq("verification_status", "pending")),
    c("listings", (q) => q.eq("status", "published")),
    c("listings", (q) => q.eq("status", "pending_review")),
    c("profiles", (q) => q.eq("role", "buyer")),
    c("campaign_briefs", (q) => q.eq("status", "open")),
    supabase.from("booking_financials").select("commission_amount, bookings!inner(status, total_price)").in("bookings.status", ["accepted", "completed"]),
  ]);
  const rows = (fin.data ?? []) as unknown as { commission_amount: number; bookings: { total_price: number } }[];
  const gmv = rows.reduce((s, r) => s + Number(r.bookings.total_price), 0);
  const revenue = rows.reduce((s, r) => s + Number(r.commission_amount), 0);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHead eyebrow="MFX admin" title="Exchange overview" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Booked value (GMV)" value={money(gmv)} hint="Accepted + completed bookings" />
        <Stat label="MFX revenue" value={money(revenue)} hint="Commission earned" />
        <Stat label="Live listings" value={live.count ?? 0} />
        <Stat label="Open briefs" value={openBriefs.count ?? 0} />
        <Stat label="Media owners" value={owners.count ?? 0} />
        <Stat label="Advertisers" value={buyers.count ?? 0} />
      </div>
      <h2 className="mt-10 text-2xl font-bold">Needs your attention</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Link href="/admin/owners" className="card flex items-center justify-between p-6 hover:border-ink">
          <div><p className="font-display text-lg font-bold">Owner verifications</p><p className="text-sm text-muted">Review documents and verify media owners</p></div>
          <span className="font-display text-4xl font-bold text-signal">{pendingOwners.count ?? 0}</span>
        </Link>
        <Link href="/admin/listings" className="card flex items-center justify-between p-6 hover:border-ink">
          <div><p className="font-display text-lg font-bold">Listings to review</p><p className="text-sm text-muted">Approve listings before they go live</p></div>
          <span className="font-display text-4xl font-bold text-signal">{pendingListings.count ?? 0}</span>
        </Link>
      </div>
    </div>
  );
}
