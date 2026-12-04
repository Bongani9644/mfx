import { date, mediaLabel, money } from "@/lib/format";
import type { Brief } from "@/lib/types";

export default function BriefSummary({ b }: { b: Brief }) {
  return (
    <div className="card p-6">
      {b.objective && (
        <>
          <p className="label">Objective</p>
          <p className="mb-4 font-medium">{b.objective}</p>
        </>
      )}
      <p className="label">The brief</p>
      <p className="whitespace-pre-line leading-relaxed">{b.description}</p>
      <div className="mt-6 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="label">Channels</p>
          <p>{b.media_types.length ? b.media_types.map(mediaLabel).join(", ") : "Open to all"}</p>
        </div>
        <div>
          <p className="label">Regions</p>
          <p>{b.target_regions.length ? b.target_regions.join(", ") : "National"}</p>
        </div>
        <div>
          <p className="label">Budget</p>
          <p>{b.budget_max ? `${money(b.budget_min)} – ${money(b.budget_max)}` : b.budget_min ? `From ${money(b.budget_min)}` : "Open"}</p>
        </div>
        <div>
          <p className="label">Flighting</p>
          <p>{date(b.start_date)} – {date(b.end_date)}</p>
        </div>
      </div>
      {b.proposals_close_at && <p className="mt-4 text-xs text-muted">Proposals close {date(b.proposals_close_at)}</p>}
    </div>
  );
}
