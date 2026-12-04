import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { date, money } from "@/lib/format";
import type { Brief } from "@/lib/types";
import { Empty, PageHead, Status } from "@/components/ui";

export const metadata = { title: "My briefs" };

export default async function BuyerBriefs() {
  const { supabase, user } = await requireRole("buyer");
  const { data } = await supabase.from("campaign_briefs").select("*, proposals(count)").eq("buyer_id", user.id).order("created_at", { ascending: false });
  const briefs = (data ?? []) as (Brief & { proposals: { count: number }[] })[];

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <PageHead eyebrow="Campaigns" title="My campaign briefs" action={<Link href="/dashboard/briefs/new" className="btn-primary">New brief</Link>} />
      {briefs.length ? (
        <div className="card divide-y divide-line">
          {briefs.map((b) => (
            <Link key={b.id} href={`/dashboard/briefs/${b.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-paper">
              <div>
                <p className="font-semibold">{b.title}</p>
                <p className="text-xs text-muted">Posted {date(b.created_at)} · Budget {b.budget_max ? money(b.budget_max) : "open"}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm"><strong>{b.proposals?.[0]?.count ?? 0}</strong> proposals</span>
                <Status s={b.status} />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <Empty title="No briefs yet" body="Describe your campaign once and let verified media owners across every channel pitch for it." href="/dashboard/briefs/new" cta="Post your first brief" />
      )}
    </div>
  );
}
