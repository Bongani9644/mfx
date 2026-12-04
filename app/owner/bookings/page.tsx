import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { date, money } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { Empty, PageHead, Status } from "@/components/ui";

export const metadata = { title: "Bookings" };

export default async function OwnerBookings() {
  const { supabase, owner } = await requireOwner();
  const { data } = await supabase
    .from("bookings")
    .select("*, listings(id, title, media_type, price_unit, city), booking_financials(owner_payout)")
    .eq("owner_id", owner.id)
    .order("created_at", { ascending: false });
  const bookings = (data ?? []) as (Booking & { booking_financials: { owner_payout: number } | null })[];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHead eyebrow="Sales" title="Bookings" sub="Requests from advertisers and awarded campaign briefs." />
      {bookings.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3">Booking</th>
                <th className="px-5 py-3">Dates</th>
                <th className="px-5 py-3">Buyer pays</th>
                <th className="px-5 py-3">Your payout</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-paper">
                  <td className="px-5 py-4">
                    <Link href={`/bookings/${b.id}`} className="font-semibold hover:text-signal">{b.listings?.title ?? "Campaign brief award"}</Link>
                    <p className="text-xs text-muted">{b.reference}</p>
                  </td>
                  <td className="px-5 py-4">{date(b.start_date)} – {date(b.end_date)}</td>
                  <td className="px-5 py-4">{money(b.total_price)}</td>
                  <td className="px-5 py-4 font-semibold">{money(b.booking_financials?.owner_payout)}</td>
                  <td className="px-5 py-4"><Status s={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No bookings yet" body="When advertisers request your media or award you a brief, it shows up here." href="/owner/briefs" cta="Browse open briefs" />
      )}
    </div>
  );
}
