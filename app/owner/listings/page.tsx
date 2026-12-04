import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { mediaLabel, money, unitShort } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { Empty, Flash, PageHead, Status, one, type SP } from "@/components/ui";

export const metadata = { title: "My listings" };

export default async function OwnerListings({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { supabase, owner } = await requireOwner();
  const { data } = await supabase.from("listings").select("*").eq("owner_id", owner.id).order("created_at", { ascending: false });
  const listings = (data ?? []) as Listing[];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHead eyebrow="Inventory" title="My listings" action={<Link href="/owner/listings/new" className="btn-primary">Add listing</Link>} />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />
      {listings.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3">Listing</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {listings.map((l) => (
                <tr key={l.id} className="hover:bg-paper">
                  <td className="px-5 py-4">
                    <Link href={`/owner/listings/${l.id}`} className="font-semibold hover:text-signal">{l.title}</Link>
                    <p className="text-xs text-muted">{[l.city, l.province].filter(Boolean).join(", ")}</p>
                  </td>
                  <td className="px-5 py-4">{mediaLabel(l.media_type)}</td>
                  <td className="px-5 py-4">{money(l.price)} / {unitShort(l.price_unit)}</td>
                  <td className="px-5 py-4"><Status s={l.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No listings yet" body="Add your first billboard, screen, station, title or route. MFX reviews each listing before it goes live." href="/owner/listings/new" cta="Add your first listing" />
      )}
    </div>
  );
}
