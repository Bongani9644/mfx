import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { mediaLabel, money, unitShort } from "@/lib/format";
import type { Brief, Listing, Proposal } from "@/lib/types";
import BriefSummary from "@/components/BriefSummary";
import { Flash, PageHead, Status, one, type SP } from "@/components/ui";
import { submitProposal } from "../../actions";

export default async function OwnerBrief({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, owner } = await requireOwner();
  const [{ data: brief }, { data: listings }, { data: mine }] = await Promise.all([
    supabase.from("campaign_briefs").select("*").eq("id", id).single(),
    supabase.from("listings").select("*").eq("owner_id", owner.id).in("status", ["published", "paused"]).order("title"),
    supabase.from("proposals").select("*").eq("brief_id", id).eq("owner_id", owner.id).maybeSingle(),
  ]);
  if (!brief) notFound();
  const b = brief as Brief;
  const p = mine as Proposal | null;
  const canEdit = b.status === "open" && (!p || ["submitted", "shortlisted", "withdrawn"].includes(p.status));

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <Link href="/owner/briefs" className="text-sm text-muted hover:text-ink">← Open briefs</Link>
      <PageHead eyebrow="Campaign brief" title={b.title} action={<Status s={b.status} />} />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />
      <BriefSummary b={b} />

      {p && (
        <div className="card mt-6 flex items-center justify-between gap-4 p-5">
          <p className="text-sm">Your proposal: <strong>{money(p.total_price)}</strong> <Status s={p.status} /></p>
          <Link href={`/proposals/${p.id}`} className="btn-ghost btn-sm">Open conversation</Link>
        </div>
      )}

      {canEdit && (
        <form action={submitProposal} className="card mt-6 space-y-5 p-6">
          <input type="hidden" name="brief_id" value={b.id} />
          <h2 className="text-xl font-bold">{p ? "Update your proposal" : "Send a proposal"}</h2>
          <div>
            <p className="label">Include your media</p>
            {(listings as Listing[] | null)?.length ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {(listings as Listing[]).map((l) => (
                  <label key={l.id} className="flex items-start gap-3 rounded-xl border border-line p-3 text-sm has-[:checked]:border-ink has-[:checked]:bg-paper">
                    <input type="checkbox" name="listing_ids" value={l.id} defaultChecked={p?.listing_ids.includes(l.id)} className="mt-1" />
                    <span>
                      <span className="block font-semibold">{l.title}</span>
                      <span className="text-xs text-muted">{mediaLabel(l.media_type)} · {money(l.price)} / {unitShort(l.price_unit)}</span>
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">You have no approved listings yet. You can still pitch, but attaching listings makes your proposal much stronger.</p>
            )}
          </div>
          <div>
            <label className="label" htmlFor="message">Your pitch</label>
            <textarea id="message" name="message" rows={6} required defaultValue={p?.message} className="input" placeholder="Why your media fits this campaign: audience, placement, flighting plan, added value…" />
            <p className="mt-1 text-xs text-muted">Contact details are hidden automatically. Keep the conversation on MFX.</p>
          </div>
          <div className="max-w-xs">
            <label className="label" htmlFor="total_price">Total price to advertiser (R, all-inclusive)</label>
            <input id="total_price" name="total_price" type="number" min={1} step="0.01" required defaultValue={p?.total_price} className="input" />
          </div>
          <button className="btn-primary">{p ? "Update proposal" : "Send proposal"}</button>
        </form>
      )}
    </div>
  );
}
