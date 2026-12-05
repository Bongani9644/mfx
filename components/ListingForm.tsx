import { MEDIA_TYPES, PRICE_UNITS, PROVINCES, publicImageUrl } from "@/lib/format";
import type { Listing } from "@/lib/types";

const SPEC_HINTS: Record<string, string[]> = {
  billboard: ["Size", "Illumination", "Facing / direction", "Traffic count"],
  digital_billboard: ["Screen size", "Slot length", "Loop length", "Operating hours"],
  radio: ["Station frequency", "Spot length", "Time band", "Listenership (BRC/RAM)"],
  tv: ["Channel", "Spot length", "Programme / daypart", "Viewership"],
  print: ["Publication", "Ad size", "Circulation", "Frequency"],
  transit: ["Vehicle / site", "Format", "Routes", "Fleet size"],
  online: ["Platform", "Format", "Monthly impressions", "Targeting"],
  other: ["Format", "Duration", "Capacity", "Notes"],
};

export default function ListingForm({ l, action }: { l?: Listing; action: (fd: FormData) => Promise<void> }) {
  const specs = Object.entries(l?.specs ?? {});
  const hints = SPEC_HINTS[l?.media_type ?? "billboard"];
  const rows = specs.length ? [...specs, ["", ""], ["", ""]] : hints.map((h) => [h, ""]);

  return (
    <form action={action} className="space-y-6">
      {l && <input type="hidden" name="id" value={l.id} />}
      <section className="card space-y-4 p-6">
        <h2 className="text-xl font-bold">The basics</h2>
        <div>
          <label className="label" htmlFor="title">Listing title</label>
          <input id="title" name="title" defaultValue={l?.title} required placeholder="e.g. N1 Gateway Billboard: Northbound" className="input" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="media_type">Media type</label>
            <select id="media_type" name="media_type" defaultValue={l?.media_type ?? "billboard"} className="input">
              {MEDIA_TYPES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="audience_reach">Audience reach (people / week or per spot)</label>
            <input id="audience_reach" name="audience_reach" type="number" min={0} defaultValue={l?.audience_reach ?? ""} className="input" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" rows={5} defaultValue={l?.description ?? ""} placeholder="What makes this media valuable: location, audience, format, restrictions…" className="input" />
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="text-xl font-bold">Location</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="province">Province / coverage</label>
            <select id="province" name="province" defaultValue={l?.province ?? "Gauteng"} className="input">
              {PROVINCES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="city">City / town</label>
            <input id="city" name="city" defaultValue={l?.city ?? ""} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="location_text">Site / landmark</label>
            <input id="location_text" name="location_text" defaultValue={l?.location_text ?? ""} placeholder="e.g. N3 near Marlboro off-ramp" className="input" />
          </div>
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="text-xl font-bold">Pricing</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="price">Price (R, all-inclusive)</label>
            <input id="price" name="price" type="number" min={1} step="0.01" defaultValue={l?.price ?? ""} required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="price_unit">Per</label>
            <select id="price_unit" name="price_unit" defaultValue={l?.price_unit ?? "per_week"} className="input">
              {PRICE_UNITS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="min_units">Minimum units</label>
            <input id="min_units" name="min_units" type="number" min={1} defaultValue={l?.min_units ?? 1} className="input" />
          </div>
        </div>
        <div className="max-w-md">
          <label className="label" htmlFor="capacity">Advertisers at the same time</label>
          <input id="capacity" name="capacity" type="number" min={0} defaultValue={l?.capacity ?? 1} className="input" />
          <p className="mt-1 text-xs text-muted">1 = exclusive (a static billboard). 6 = a screen rotating six ads. 0 = unlimited (radio spots, print insertions). Days that reach this number show as fully booked.</p>
        </div>
        <p className="rounded-xl bg-paper p-3 text-xs text-muted">
          This is the price advertisers see and pay. The MFX service fee comes out of it and is never shown to buyers. You&apos;ll see your payout on every booking.
        </p>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="text-xl font-bold">Specifications</h2>
        <div className="space-y-2">
          {rows.map(([k, v], i) => (
            <div key={i} className="grid grid-cols-2 gap-2">
              <input name="spec_key" defaultValue={k} placeholder="Spec" className="input" />
              <input name="spec_val" defaultValue={v} placeholder="Value" className="input" />
            </div>
          ))}
        </div>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="text-xl font-bold">Photos</h2>
        {l?.image_paths?.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {l.image_paths.map((p) => (
              <label key={p} className="relative block overflow-hidden rounded-xl ring-1 ring-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={publicImageUrl(p)} alt="" className="aspect-[4/3] w-full object-cover" />
                <span className="absolute bottom-0 left-0 right-0 flex items-center gap-2 bg-paper/90 px-2 py-1 text-xs">
                  <input type="checkbox" name="keep_image" value={p} defaultChecked /> Keep
                </span>
              </label>
            ))}
          </div>
        ) : null}
        <input name="images" type="file" accept="image/*" multiple className="input file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-3 file:py-1 file:text-xs file:font-semibold file:text-paper" />
        <p className="text-xs text-muted">The first photo is the cover. Use clear photos of the actual site or a sample of the ad format.</p>
      </section>

      <div className="flex flex-wrap gap-3">
        <button name="intent" value="save" className="btn-ghost">Save {l ? "changes" : "as draft"}</button>
        {(!l || ["draft", "rejected"].includes(l.status)) && (
          <button name="intent" value="submit" className="btn-primary">Submit for review</button>
        )}
      </div>
    </form>
  );
}
