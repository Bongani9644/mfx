import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

type Day = { day: string; booked: number; capacity: number; blocked: boolean };

const iso = (d: Date) => d.toISOString().slice(0, 10);
const monthStart = (ym?: string) => {
  const now = new Date();
  const m = ym && /^\d{4}-\d{2}$/.test(ym) ? new Date(`${ym}-01T00:00:00Z`) : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return m;
};
const addMonths = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
const ym = (d: Date) => iso(d).slice(0, 7);

/** Two-month availability view. Shows how full each day is without revealing who booked it. */
export default async function AvailabilityCalendar({ listingId, month, basePath }: { listingId: string; month?: string; basePath: string }) {
  const start = monthStart(month);
  const end = new Date(addMonths(start, 2).getTime() - 86400000);
  const supabase = await createClient();
  const { data } = await supabase.rpc("listing_calendar", { p_listing: listingId, p_from: iso(start), p_to: iso(end) });
  const byDay = new Map(((data ?? []) as Day[]).map((d) => [d.day, d]));
  const today = iso(new Date());
  const sep = basePath.includes("?") ? "&" : "?";
  const thisMonth = ym(monthStart());

  return (
    <div className="card p-5" id="availability">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">Availability</h2>
        <div className="flex gap-2">
          {ym(start) > thisMonth && (
            <Link scroll={false} href={`${basePath}${sep}m=${ym(addMonths(start, -1))}#availability`} className="btn-ghost btn-sm" aria-label="Previous month">←</Link>
          )}
          <Link scroll={false} href={`${basePath}${sep}m=${ym(addMonths(start, 1))}#availability`} className="btn-ghost btn-sm" aria-label="Next month">→</Link>
        </div>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        {[0, 1].map((offset) => {
          const m = addMonths(start, offset);
          const daysIn = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 0)).getUTCDate();
          const lead = (m.getUTCDay() + 6) % 7; // Monday first
          return (
            <div key={offset}>
              <p className="mb-2 font-display font-bold">{m.toLocaleDateString("en-ZA", { month: "long", year: "numeric", timeZone: "UTC" })}</p>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted">
                {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1 text-center text-xs">
                {Array.from({ length: lead }).map((_, i) => <span key={`l${i}`} />)}
                {Array.from({ length: daysIn }).map((_, i) => {
                  const key = iso(new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), i + 1)));
                  const d = byDay.get(key);
                  const past = key < today;
                  const full = d && d.capacity > 0 && d.booked >= d.capacity;
                  const partial = d && d.booked > 0 && !full;
                  const cls = past
                    ? "text-stone-300"
                    : d?.blocked
                      ? "bg-stone-300 text-stone-600 line-through"
                      : full
                        ? "bg-ink text-paper"
                        : partial
                          ? "bg-signal-soft text-signal-dark font-semibold"
                          : "bg-emerald-50 text-emerald-900";
                  const title = past ? "" : d?.blocked ? "Unavailable" : full ? "Fully booked" : partial ? `${d!.booked} of ${d!.capacity || "∞"} booked` : "Available";
                  return (
                    <span key={key} title={title} className={`rounded-md py-1.5 ${cls}`}>
                      {i + 1}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-emerald-50 ring-1 ring-emerald-200" /> Available</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-signal-soft" /> Partly booked</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-ink" /> Fully booked</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-stone-300" /> Unavailable</span>
      </div>
    </div>
  );
}
