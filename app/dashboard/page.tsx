import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { date, mediaLabel, money } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { Empty, Flash, PageHead, Stat, Status, one, type SP } from "@/components/ui";

export const metadata = { title: "My bookings" };

export default async function BuyerDashboard({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { supabase, user, profile } = await requireRole("buyer");
  const [{ data }, { count: openBriefs }] = await Promise.all([
    supabase.from("bookings").select("*, listings(id, title, media_type, price_unit, city), media_owners(company_name)").eq("buyer_id", user.id).order("created_at", { ascending: false }),
    supabase.from("campaign_briefs").select("id", { count: "exact", head: true }).eq("buyer_id", user.id).eq("status", "open"),
  ]);
  const bookings = (data ?? []) as Booking[];
  const committed = bookings.filter((b) => ["accepted", "completed"].includes(b.status)).reduce((s, b) => s + Number(b.total_price), 0);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHead
        eyebrow={profile.company ?? "Advertiser"}
        title="My bookings"
        action={
          <div className="flex gap-2">
            <Link href="/dashboard/briefs/new" className="btn-ghost">Post a brief</Link>
            <Link href="/marketplace" className="btn-primary">Browse media</Link>
          </div>
        }
      />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Awaiting owner" value={bookings.filter((b) => b.status === "requested").length} />
        <Stat label="Open briefs" value={openBriefs ?? 0} hint="Collecting proposals" />
        <Stat label="Committed spend" value={money(committed)} hint="Accepted + completed" />
      </div>
      {bookings.length ? (
        <div className="card divide-y divide-line">
          {bookings.map((b) => (
            <Link key={b.id} href={`/bookings/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-paper">
              <div>
                <p className="font-semibold">{b.listings?.title ?? "Campaign brief award"}</p>
                <p className="text-xs text-muted">
                  {b.reference} · {b.media_owners?.company_name} · {b.listings ? mediaLabel(b.listings.media_type) : "Brief"} · {date(b.start_date)} – {date(b.end_date)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display font-bold">{money(b.total_price)}</span>
                <Status s={b.status} />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <Empty title="No bookings yet" body="Find media on the marketplace, or post a brief and let media owners compete for your campaign." href="/marketplace" cta="Browse media" />
      )}
    </div>
  );
}
