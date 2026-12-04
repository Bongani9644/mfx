import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { date, money } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { Empty, PageHead, Status } from "@/components/ui";

export const metadata = { title: "All bookings" };

type Row = Booking & {
  booking_financials: { commission_amount: number; owner_payout: number } | null;
  profiles: { full_name: string; company: string | null } | null;
};

export default async function AdminBookings() {
  const { supabase } = await requireRole("admin");
  const { data } = await supabase
    .from("bookings")
    .select("*, listings(id, title, media_type, price_unit, city), media_owners(company_name), profiles(full_name, company), booking_financials(commission_amount, owner_payout)")
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as Row[];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHead eyebrow="Ledger" title="All bookings" />
      {rows.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Media / owner</th>
                <th className="px-4 py-3">Advertiser</th>
                <th className="px-4 py-3">Start</th>
                <th className="px-4 py-3 text-right">Buyer pays</th>
                <th className="px-4 py-3 text-right">MFX fee</th>
                <th className="px-4 py-3 text-right">Owner payout</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((b) => (
                <tr key={b.id} className="hover:bg-paper">
                  <td className="px-4 py-3"><Link href={`/bookings/${b.id}`} className="font-mono text-xs font-semibold hover:text-signal">{b.reference}</Link></td>
                  <td className="px-4 py-3">{b.listings?.title ?? "Brief award"}<p className="text-xs text-muted">{b.media_owners?.company_name}</p></td>
                  <td className="px-4 py-3">{b.profiles?.company ?? b.profiles?.full_name}</td>
                  <td className="px-4 py-3">{date(b.start_date)}</td>
                  <td className="px-4 py-3 text-right">{money(b.total_price)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-signal">{money(b.booking_financials?.commission_amount)}</td>
                  <td className="px-4 py-3 text-right">{money(b.booking_financials?.owner_payout)}</td>
                  <td className="px-4 py-3"><Status s={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No bookings yet" />
      )}
    </div>
  );
}
