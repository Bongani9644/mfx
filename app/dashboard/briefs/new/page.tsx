import { requireRole } from "@/lib/auth";
import { MEDIA_TYPES, PROVINCES } from "@/lib/format";
import { Flash, PageHead, one, type SP } from "@/components/ui";
import { createBrief } from "../../actions";

export const metadata = { title: "Post a campaign brief" };

export default async function NewBrief({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  await requireRole("buyer");
  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <PageHead eyebrow="Post a brief" title="Tell media owners what you need" sub="Verified owners across every channel will send you proposals. Compare them side by side and award the best one." />
      <Flash error={one(sp.error)} notice={one(sp.notice)} />
      <form action={createBrief} className="space-y-6">
        <section className="card space-y-4 p-6">
          <div>
            <label className="label" htmlFor="title">Campaign name</label>
            <input id="title" name="title" required placeholder="e.g. Summer launch: Gauteng commuters" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="objective">Objective</label>
            <input id="objective" name="objective" placeholder="Awareness, footfall, sign-ups, public information…" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="description">Brief</label>
            <textarea id="description" name="description" rows={7} required className="input" placeholder="Who you're trying to reach, the message, creative you have ready, any must-haves or no-gos…" />
          </div>
        </section>

        <section className="card space-y-5 p-6">
          <div>
            <p className="label">Channels you&apos;re open to (leave blank for all)</p>
            <div className="flex flex-wrap gap-2">
              {MEDIA_TYPES.map((m) => (
                <label key={m.value} className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper">
                  <input type="checkbox" name="media_types" value={m.value} className="sr-only" />
                  {m.label}
                </label>
              ))}
            </div>
          </div>
          <div>
            <p className="label">Target regions</p>
            <div className="flex flex-wrap gap-2">
              {PROVINCES.map((p) => (
                <label key={p} className="cursor-pointer rounded-full border border-line px-4 py-2 text-sm has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper">
                  <input type="checkbox" name="target_regions" value={p} className="sr-only" />
                  {p}
                </label>
              ))}
            </div>
          </div>
        </section>

        <section className="card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="label" htmlFor="budget_min">Budget from (R)</label>
            <input id="budget_min" name="budget_min" type="number" min={0} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="budget_max">Budget to (R)</label>
            <input id="budget_max" name="budget_max" type="number" min={0} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="start_date">Flight start</label>
            <input id="start_date" name="start_date" type="date" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="end_date">Flight end</label>
            <input id="end_date" name="end_date" type="date" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="proposals_close_at">Proposals close</label>
            <input id="proposals_close_at" name="proposals_close_at" type="date" className="input" />
          </div>
        </section>

        <button className="btn-primary px-6 py-3 text-base">Publish brief</button>
      </form>
    </div>
  );
}
