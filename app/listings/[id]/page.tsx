import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { mediaLabel, money, number, publicImageUrl, unitShort } from "@/lib/format";
import type { Listing } from "@/lib/types";
import MediaGlyph from "@/components/MediaGlyph";
import AvailabilityCalendar from "@/components/AvailabilityCalendar";
import { Flash, one, type SP } from "@/components/ui";
import { requestBooking } from "./actions";

export default async function ListingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, profile } = await getSession();
  const { data } = await supabase.from("listings").select("*, media_owners(company_name, verification_status, description, website)").eq("id", id).single();
  if (!data) notFound();
  const l = data as Listing & { media_owners: { company_name: string; verification_status: string; description: string | null; website: string | null } | null };
  const specs = Object.entries(l.specs ?? {}).filter(([, v]) => v);
  const isPreview = l.status !== "published";

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <Link href="/marketplace" className="text-sm text-muted hover:text-ink">← Back to marketplace</Link>
      {isPreview && <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">Preview: this listing isn&apos;t live on the marketplace.</div>}

      <div className="mt-5 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <div className="overflow-hidden rounded-3xl bg-ink">
            {l.image_paths?.[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={publicImageUrl(l.image_paths[0])} alt={l.title} className="aspect-[16/9] w-full object-cover" />
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#2a2f38,#0e1116)]">
                <MediaGlyph type={l.media_type} className="h-24 w-24 text-paper/25" />
              </div>
            )}
          </div>
          {l.image_paths?.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {l.image_paths.slice(1, 5).map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p} src={publicImageUrl(p)} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
              ))}
            </div>
          )}

          <p className="eyebrow mt-8">{mediaLabel(l.media_type)}</p>
          <h1 className="mt-2 text-4xl font-bold">{l.title}</h1>
          <p className="mt-2 text-muted">{[l.location_text, l.city, l.province].filter(Boolean).join(" · ")}</p>

          {l.description && <p className="mt-6 whitespace-pre-line leading-relaxed">{l.description}</p>}

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <div className="card p-4">
              <p className="label">Audience reach</p>
              <p className="font-display text-xl font-bold">{number(l.audience_reach)}</p>
            </div>
            <div className="card p-4">
              <p className="label">Minimum booking</p>
              <p className="font-display text-xl font-bold">{l.min_units} {unitShort(l.price_unit)}{l.min_units > 1 ? "s" : ""}</p>
            </div>
            <div className="card p-4">
              <p className="label">Region</p>
              <p className="font-display text-xl font-bold">{l.province ?? "—"}</p>
            </div>
          </div>

          <div className="mt-8">
            <AvailabilityCalendar listingId={l.id} month={one(sp.m)} basePath={`/listings/${l.id}`} />
          </div>

          {specs.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-bold">Specifications</h2>
              <dl className="card mt-3 divide-y divide-line">
                {specs.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-2 gap-4 px-5 py-3 text-sm">
                    <dt className="text-muted">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {l.media_owners && (
            <div className="card mt-8 p-5">
              <p className="label">Media owner</p>
              <p className="flex items-center gap-2 font-display text-lg font-bold">
                {l.media_owners.company_name}
                {l.media_owners.verification_status === "verified" && <span className="pill bg-emerald-100 text-emerald-900">✓ MFX verified</span>}
              </p>
              {l.media_owners.description && <p className="mt-2 text-sm text-muted">{l.media_owners.description}</p>}
            </div>
          )}
        </div>

        {/* Booking panel */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6 shadow-sm">
            <p>
              <span className="font-display text-3xl font-bold">{money(l.price)}</span>
              <span className="text-muted"> / {unitShort(l.price_unit)}</span>
            </p>
            <p className="mt-1 text-xs text-muted">All-inclusive price. No extra fees at checkout.</p>
            <p className="mt-1 text-xs text-muted">{l.capacity === 1 ? "Exclusive: one advertiser at a time." : l.capacity > 1 ? `Shared: up to ${l.capacity} advertisers at a time.` : ""} <a href="#availability" className="underline">Check availability</a></p>
            <div className="mt-5">
              <Flash error={one(sp.error)} notice={one(sp.notice)} />
            </div>
            {!profile ? (
              <Link href={`/login?next=/listings/${l.id}`} className="btn-primary w-full">Sign in to book</Link>
            ) : profile.role !== "buyer" ? (
              <p className="rounded-xl bg-paper p-4 text-sm text-muted">Bookings are made from an advertiser account.</p>
            ) : isPreview ? null : (
              <form action={requestBooking} className="space-y-4">
                <input type="hidden" name="listing_id" value={l.id} />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label" htmlFor="start">Start</label>
                    <input id="start" name="start" type="date" required min={new Date().toISOString().slice(0, 10)} className="input" />
                  </div>
                  <div>
                    <label className="label" htmlFor="end">End</label>
                    <input id="end" name="end" type="date" className="input" />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="units">Number of {unitShort(l.price_unit)}s</label>
                  <input id="units" name="units" type="number" min={l.min_units} defaultValue={l.min_units} required className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="message">Note to the media owner</label>
                  <textarea id="message" name="message" rows={3} className="input" placeholder="Campaign, creative timing, anything they should know…" />
                </div>
                <button className="btn-primary w-full">Request booking</button>
                <p className="text-center text-xs text-muted">You won&apos;t be charged until the owner confirms.</p>
              </form>
            )}
          </div>
          <div className="mt-4 rounded-2xl border border-dashed border-line p-5 text-sm">
            <p className="font-semibold">Planning a bigger campaign?</p>
            <p className="mt-1 text-muted">Post a brief and let owners across every channel pitch for it.</p>
            <Link href="/dashboard/briefs/new" className="mt-3 inline-block font-semibold text-signal">Post a brief →</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
