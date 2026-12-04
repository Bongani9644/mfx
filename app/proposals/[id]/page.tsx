import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { date, mediaLabel, money, unitShort } from "@/lib/format";
import type { Brief, Listing, Message, Proposal } from "@/lib/types";
import BriefSummary from "@/components/BriefSummary";
import Thread from "@/components/Thread";
import { Flash, Status, one, type SP } from "@/components/ui";
import { setProposalStatus } from "@/app/dashboard/actions";
import { withdrawProposal } from "@/app/owner/actions";

export default async function ProposalPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user, profile } = await getSession();
  if (!user || !profile) redirect("/login");

  const { data } = await supabase.from("proposals").select("*, media_owners(company_name, verification_status, profile_id)").eq("id", id).single();
  if (!data) notFound();
  const p = data as Proposal & { media_owners: { company_name: string; verification_status: string; profile_id: string } | null };
  const [{ data: brief }, { data: listings }, { data: msgs }, { data: booking }] = await Promise.all([
    supabase.from("campaign_briefs").select("*").eq("id", p.brief_id).single(),
    p.listing_ids.length ? supabase.from("listings").select("*").in("id", p.listing_ids) : Promise.resolve({ data: [] }),
    supabase.from("messages").select("*").eq("proposal_id", p.id).order("created_at"),
    supabase.from("bookings").select("id").eq("proposal_id", p.id).maybeSingle(),
  ]);
  const b = brief as Brief;
  const isOwner = p.media_owners?.profile_id === user.id;
  const isBuyer = b?.buyer_id === user.id;
  const decidable = (isBuyer || profile.role === "admin") && b && ["open", "closed"].includes(b.status) && !["accepted", "withdrawn"].includes(p.status);

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <Link href={isOwner ? `/owner/briefs/${p.brief_id}` : `/dashboard/briefs/${p.brief_id}`} className="text-sm text-muted hover:text-ink">← Back to brief</Link>
      <div className="mb-6 mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Proposal for “{b?.title}”</p>
          <h1 className="text-3xl font-bold">{p.media_owners?.company_name}</h1>
          <p className="mt-1 text-sm text-muted">Sent {date(p.created_at)}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl font-bold">{money(p.total_price)}</p>
          <Status s={p.status} />
        </div>
      </div>
      <Flash error={one(sp.error)} notice={one(sp.notice)} />

      {booking && (
        <Link href={`/bookings/${booking.id}`} className="mb-4 block rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-900 ring-1 ring-emerald-200">
          This proposal was accepted. View the booking →
        </Link>
      )}

      <div className="card p-6">
        <p className="label">The pitch</p>
        <p className="whitespace-pre-line leading-relaxed">{p.message}</p>
      </div>

      {(listings as Listing[] | null)?.length ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(listings as Listing[]).map((l) => (
            <Link key={l.id} href={`/listings/${l.id}`} className="card p-4 hover:border-ink">
              <p className="font-semibold">{l.title}</p>
              <p className="text-xs text-muted">{mediaLabel(l.media_type)} · {[l.city, l.province].filter(Boolean).join(", ")} · rate card {money(l.price)} / {unitShort(l.price_unit)}</p>
            </Link>
          ))}
        </div>
      ) : null}

      {decidable && (
        <form action={setProposalStatus} className="mt-4 flex flex-wrap gap-2">
          <input type="hidden" name="id" value={p.id} />
          {p.status !== "shortlisted" && <button name="status" value="shortlisted" className="btn-ghost">Shortlist</button>}
          {p.status !== "rejected" && <button name="status" value="rejected" className="btn-ghost">Decline</button>}
          <button name="status" value="accepted" className="btn-primary">Accept & book for {money(p.total_price)}</button>
        </form>
      )}
      {isOwner && !["accepted", "withdrawn", "rejected"].includes(p.status) && (
        <form action={withdrawProposal} className="mt-4">
          <input type="hidden" name="id" value={p.id} />
          <button className="text-sm font-semibold text-red-700 hover:underline">Withdraw proposal</button>
        </form>
      )}

      {b && !isOwner && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-semibold">Show your brief</summary>
          <div className="mt-3"><BriefSummary b={b} /></div>
        </details>
      )}

      <Thread messages={(msgs ?? []) as Message[]} me={user.id} proposalId={p.id} disabled={p.status === "withdrawn"} />
    </div>
  );
}
