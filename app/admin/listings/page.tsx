import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { mediaLabel, money, publicImageUrl, unitShort } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { Empty, Flash, PageHead, Status, one, type SP } from "@/components/ui";
import { reviewListing } from "../actions";

export const metadata = { title: "Listing review" };

export default async function AdminListings({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const filter = one(sp.f) ?? "pending_review";
  const { supabase } = await requireRole("admin");
  let q = supabase.from("listings").select("*, media_owners(company_name, verification_status)").order("updated_at", { ascending: false });
  if (filter !== "all") q = q.eq("status", filter);
  const { data } = await q;
  const listings = (data ?? []) as Listing[];

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <PageHead eyebrow="Quality control" title="Listing review" />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />
      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        {[["pending_review", "In review"], ["published", "Live"], ["paused", "Paused"], ["rejected", "Rejected"], ["draft", "Drafts"], ["all", "All"]].map(([f, l]) => (
          <a key={f} href={`?f=${f}`} className={`pill px-4 py-2 ${filter === f ? "bg-ink text-paper" : "bg-card ring-1 ring-line"}`}>{l}</a>
        ))}
      </div>
      {listings.length ? (
        <div className="space-y-4">
          {listings.map((l) => (
            <div key={l.id} className="card grid gap-5 p-5 md:grid-cols-[180px_1fr]">
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-ink">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {l.image_paths?.[0] && <img src={publicImageUrl(l.image_paths[0])} alt="" className="h-full w-full object-cover" />}
              </div>
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link href={`/listings/${l.id}`} className="font-display text-lg font-bold hover:text-signal">{l.title}</Link>
                    <p className="text-sm text-muted">
                      {mediaLabel(l.media_type)} · {[l.city, l.province].filter(Boolean).join(", ")} · {money(l.price)} / {unitShort(l.price_unit)}
                    </p>
                    <p className="text-sm">
                      {l.media_owners?.company_name}{" "}
                      <span className="text-xs text-muted">({l.media_owners?.verification_status === "verified" ? "verified owner" : "owner not verified yet"})</span>
                    </p>
                  </div>
                  <Status s={l.status} />
                </div>
                {l.description && <p className="mt-2 line-clamp-2 text-sm text-muted">{l.description}</p>}
                <form action={reviewListing} className="mt-4 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={l.id} />
                  <input name="notes" placeholder="Feedback to the owner" className="input min-w-56 flex-1" />
                  {l.status !== "published" && <button name="status" value="published" className="btn-primary btn-sm">Approve & publish</button>}
                  {l.status !== "rejected" && <button name="status" value="rejected" className="btn-ghost btn-sm">Reject</button>}
                  {l.status === "published" && <button name="status" value="paused" className="btn-ghost btn-sm">Take offline</button>}
                </form>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty title="All clear" body="No listings match this filter." />
      )}
    </div>
  );
}
