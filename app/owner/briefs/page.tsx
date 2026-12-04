import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { date, mediaLabel, money } from "@/lib/format";
import type { Brief, Proposal } from "@/lib/types";
import { Empty, PageHead, Status } from "@/components/ui";

export const metadata = { title: "Campaign briefs" };

export default async function OwnerBriefs() {
  const { supabase, owner } = await requireOwner();

  if (owner.verification_status !== "verified") {
    return (
      <div className="mx-auto max-w-4xl px-5 py-10">
        <PageHead eyebrow="Opportunities" title="Campaign briefs" />
        <Empty title="Get verified to see live briefs" body="Advertisers post campaign briefs that only verified media owners can see and pitch for." href="/owner/profile" cta="Complete verification" />
      </div>
    );
  }

  const [{ data: briefs }, { data: mine }] = await Promise.all([
    supabase.from("campaign_briefs").select("*").eq("status", "open").order("created_at", { ascending: false }),
    supabase.from("proposals").select("*").eq("owner_id", owner.id),
  ]);
  const myByBrief = new Map(((mine ?? []) as Proposal[]).map((p) => [p.brief_id, p]));

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHead eyebrow="Opportunities" title="Open campaign briefs" sub="Advertisers looking for media. Pitch with your listings and a price." />
      {(briefs as Brief[] | null)?.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {(briefs as Brief[]).map((b) => {
            const p = myByBrief.get(b.id);
            return (
              <Link key={b.id} href={`/owner/briefs/${b.id}`} className="card block p-6 transition hover:border-ink">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-display text-xl font-bold">{b.title}</p>
                  {p ? <Status s={p.status} /> : <span className="pill bg-signal-soft text-signal-dark">New</span>}
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-muted">{b.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {b.media_types.map((m) => <span key={m} className="pill bg-paper ring-1 ring-line">{mediaLabel(m)}</span>)}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
                  <div><p className="text-muted">Budget</p><p className="font-semibold">{b.budget_max ? `${money(b.budget_min)} – ${money(b.budget_max)}` : "Open"}</p></div>
                  <div><p className="text-muted">Flighting</p><p className="font-semibold">{date(b.start_date)}</p></div>
                  <div><p className="text-muted">Closes</p><p className="font-semibold">{date(b.proposals_close_at)}</p></div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <Empty title="No open briefs right now" body="New briefs appear here as advertisers post them." />
      )}
    </div>
  );
}
