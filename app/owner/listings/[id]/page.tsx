import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import type { Listing } from "@/lib/types";
import ListingForm from "@/components/ListingForm";
import AvailabilityCalendar from "@/components/AvailabilityCalendar";
import { date } from "@/lib/format";
import { Flash, PageHead, Status, one, type SP } from "@/components/ui";
import { addBlackout, deleteListing, removeBlackout, setListingStatus, updateListing } from "../../actions";

export default async function EditListing({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, owner } = await requireOwner();
  const { data } = await supabase.from("listings").select("*").eq("id", id).eq("owner_id", owner.id).single();
  if (!data) notFound();
  const l = data as Listing;
  const { data: blackouts } = await supabase.from("listing_blackouts").select("*").eq("listing_id", l.id).order("start_date");

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <Link href="/owner/listings" className="text-sm text-muted hover:text-ink">← My listings</Link>
      <PageHead title={l.title} action={<div className="flex items-center gap-3"><Status s={l.status} /><Link href={`/listings/${l.id}`} className="btn-ghost btn-sm">Preview</Link></div>} />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />

      {l.status === "rejected" && l.review_notes && (
        <div className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-900 ring-1 ring-red-200">
          <p className="font-semibold">MFX feedback</p>
          <p className="mt-1">{l.review_notes}</p>
        </div>
      )}
      {l.status === "pending_review" && <div className="mb-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">MFX is reviewing this listing. It goes live as soon as it&apos;s approved.</div>}
      {owner.verification_status !== "verified" && l.status !== "published" && (
        <div className="mb-6 rounded-xl bg-paper p-4 text-sm ring-1 ring-line">Tip: listings from verified owners are approved fastest. <Link href="/owner/profile" className="font-semibold underline">Finish verification</Link></div>
      )}

      {(l.status === "published" || (l.status === "paused" && l.approved_at)) && (
        <form action={setListingStatus} className="card mb-6 flex items-center justify-between gap-4 p-5">
          <input type="hidden" name="id" value={l.id} />
          <p className="text-sm">{l.status === "published" ? "This listing is live on the marketplace." : "This listing is paused and hidden from buyers."}</p>
          <button name="status" value={l.status === "published" ? "paused" : "published"} className="btn-ghost btn-sm">
            {l.status === "published" ? "Pause listing" : "Make live again"}
          </button>
        </form>
      )}

      <div className="mb-6 space-y-4">
        <AvailabilityCalendar listingId={l.id} month={one(sp.m)} basePath={`/owner/listings/${l.id}`} />
        <div className="card p-5">
          <h3 className="font-display text-lg font-bold">Block out dates</h3>
          <p className="text-xs text-muted">For maintenance, private deals or anything that makes the media unavailable. Buyers see these days as unavailable and can&apos;t request them.</p>
          <form action={addBlackout} className="mt-3 flex flex-wrap items-end gap-2">
            <input type="hidden" name="listing_id" value={l.id} />
            <div><label className="label" htmlFor="bo_start">From</label><input id="bo_start" name="start_date" type="date" required className="input" /></div>
            <div><label className="label" htmlFor="bo_end">To</label><input id="bo_end" name="end_date" type="date" className="input" /></div>
            <button className="btn-dark">Block dates</button>
          </form>
          {blackouts?.length ? (
            <ul className="mt-4 divide-y divide-line rounded-xl border border-line text-sm">
              {blackouts.map((b) => (
                <li key={b.id} className="flex items-center justify-between px-4 py-2">
                  <span>{date(b.start_date)}{b.end_date !== b.start_date && <> – {date(b.end_date)}</>}</span>
                  <form action={removeBlackout}>
                    <input type="hidden" name="listing_id" value={l.id} />
                    <input type="hidden" name="id" value={b.id} />
                    <button className="text-xs font-semibold text-red-700 hover:underline">Remove</button>
                  </form>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <p className="mb-4 text-xs text-muted">Changing the title, type or price of a live listing sends it back to MFX for a quick review.</p>
      <ListingForm l={l} action={updateListing} />

      <form action={deleteListing} className="mt-10 border-t border-line pt-6">
        <input type="hidden" name="id" value={l.id} />
        <button className="text-sm font-semibold text-red-700 hover:underline">Delete this listing</button>
      </form>
    </div>
  );
}
