import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { date, money } from "@/lib/format";
import type { Brief, Proposal } from "@/lib/types";
import BriefSummary from "@/components/BriefSummary";
import { Empty, Flash, PageHead, Status, one, type SP } from "@/components/ui";
import { setBriefStatus, setProposalStatus } from "../../actions";

export default async function BuyerBrief({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user } = await requireRole("buyer");
  const [{ data: brief }, { data: props }] = await Promise.all([
    supabase.from("campaign_briefs").select("*").eq("id", id).eq("buyer_id", user.id).single(),
    supabase.from("proposals").select("*, media_owners(company_name, verification_status)").eq("brief_id", id).neq("status", "withdrawn").order("total_price"),
  ]);
  if (!brief) notFound();
  const b = brief as Brief;
  const proposals = (props ?? []) as Proposal[];
  const decidable = ["open", "closed"].includes(b.status);
  const here = `/dashboard/briefs/${b.id}`;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <Link href="/dashboard/briefs" className="text-sm text-muted hover:text-ink">← My briefs</Link>
      <PageHead
        eyebrow="Campaign brief"
        title={b.title}
        action={
          <div className="flex items-center gap-2">
            <Status s={b.status} />
            {decidable && (
              <form action={setBriefStatus} className="flex gap-2">
                <input type="hidden" name="id" value={b.id} />
                {b.status === "open" ? (
                  <button name="status" value="closed" className="btn-ghost btn-sm">Stop new proposals</button>
                ) : (
                  <button name="status" value="open" className="btn-ghost btn-sm">Re-open</button>
                )}
                <button name="status" value="cancelled" className="btn-ghost btn-sm">Cancel brief</button>
              </form>
            )}
          </div>
        }
      />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />
      <BriefSummary b={b} />

      <h2 className="mt-10 text-2xl font-bold">Proposals <span className="text-muted">({proposals.length})</span></h2>
      <p className="mb-4 text-sm text-muted">Sorted by price. Shortlist the ones you like, chat with owners, then accept one to confirm the booking.</p>
      {proposals.length ? (
        <div className="space-y-4">
          {proposals.map((p) => (
            <div key={p.id} className={`card p-6 ${p.status === "accepted" ? "ring-2 ring-emerald-500" : p.status === "shortlisted" ? "ring-2 ring-violet-300" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="flex items-center gap-2 font-display text-lg font-bold">
                    {p.media_owners?.company_name}
                    {p.media_owners?.verification_status === "verified" && <span className="pill bg-emerald-100 text-emerald-900">✓ Verified</span>}
                  </p>
                  <p className="text-xs text-muted">Received {date(p.created_at)} · {p.listing_ids.length} listing{p.listing_ids.length === 1 ? "" : "s"} attached</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl font-bold">{money(p.total_price)}</p>
                  <Status s={p.status} />
                </div>
              </div>
              <p className="mt-4 line-clamp-4 whitespace-pre-line text-sm">{p.message}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href={`/proposals/${p.id}`} className="btn-ghost btn-sm">View & message</Link>
                {decidable && p.status !== "accepted" && (
                  <form action={setProposalStatus} className="flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="return_to" value={here} />
                    {p.status !== "shortlisted" && <button name="status" value="shortlisted" className="btn-ghost btn-sm">Shortlist</button>}
                    {p.status !== "rejected" && <button name="status" value="rejected" className="btn-ghost btn-sm">Decline</button>}
                    <button name="status" value="accepted" className="btn-primary btn-sm">Accept & book</button>
                  </form>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty title="No proposals yet" body="Verified media owners have been notified. Proposals will appear here as they come in." />
      )}
    </div>
  );
}
