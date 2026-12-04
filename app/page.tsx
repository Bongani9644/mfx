import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { MEDIA_TYPES } from "@/lib/format";
import type { Listing } from "@/lib/types";
import ListingCard from "@/components/ListingCard";
import MediaGlyph from "@/components/MediaGlyph";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select("*, media_owners(company_name, verification_status)")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(6);
  const listings = (data ?? []) as Listing[];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink text-paper">
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-[1.2fr_1fr] md:py-28">
          <div>
            <p className="eyebrow mb-5">The Media &amp; Campaign Exchange</p>
            <h1 className="text-5xl font-bold leading-[1.02] md:text-7xl">
              Every channel.
              <br />
              One exchange<span className="text-signal">.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-paper/70">
              Book billboards, digital screens, radio, TV, print and transit from verified South African media owners. Or post a campaign brief and let
              them compete for it.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/marketplace" className="btn-primary px-6 py-3 text-base">
                Browse media
              </Link>
              <Link href="/dashboard/briefs/new" className="btn border border-white/25 px-6 py-3 text-base text-paper hover:border-white">
                Post a campaign brief
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 self-center">
            {MEDIA_TYPES.slice(0, 6).map((m, i) => (
              <Link
                key={m.value}
                href={`/marketplace?type=${m.value}`}
                className={`group rounded-2xl border border-white/10 p-5 transition hover:border-signal ${i === 1 ? "bg-signal text-white" : "bg-white/[0.04]"}`}
              >
                <MediaGlyph type={m.value} className={`mb-6 h-7 w-7 ${i === 1 ? "text-white" : "text-signal"}`} />
                <p className="font-display text-lg font-bold">{m.label}</p>
                <p className={`text-xs ${i === 1 ? "text-white/80" : "text-paper/50"}`}>{m.blurb}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20">
        <p className="eyebrow mb-3">How it works</p>
        <h2 className="max-w-2xl text-4xl font-bold">Two ways to buy media, both handled end to end on MFX.</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="card p-8">
            <p className="font-display text-sm font-bold text-signal">BOOK DIRECT</p>
            <h3 className="mt-2 text-2xl font-bold">Know what you want? Book it.</h3>
            <ol className="mt-6 space-y-4 text-sm">
              {["Search verified inventory by channel, region, reach and price", "Request dates and quantities, with the price shown upfront and all-inclusive", "The media owner confirms, and you manage everything in one place"].map((t, i) => (
                <li key={t} className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink font-display text-xs font-bold text-paper">{i + 1}</span>
                  <span className="pt-1">{t}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="card border-ink bg-ink p-8 text-paper">
            <p className="font-display text-sm font-bold text-signal">POST A BRIEF</p>
            <h3 className="mt-2 text-2xl font-bold">Not sure? Let media owners compete.</h3>
            <ol className="mt-6 space-y-4 text-sm">
              {["Describe your campaign: objective, audience, regions, budget and dates", "Verified owners across every channel send you proposals", "Compare side by side, shortlist, and award, all on-platform"].map((t, i) => (
                <li key={t} className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-signal font-display text-xs font-bold text-white">{i + 1}</span>
                  <span className="pt-1 text-paper/80">{t}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-line bg-card">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-3">
          {[
            ["Verified owners only", "Every media owner and listing is checked by MFX before it goes live."],
            ["One all-in price", "What you see is what you pay. No surprise add-ons or agency mark-ups."],
            ["Everything on record", "Briefs, proposals, bookings and messages in one auditable trail."],
          ].map(([t, b]) => (
            <div key={t}>
              <p className="font-display text-lg font-bold">{t}</p>
              <p className="mt-1 text-sm text-muted">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Latest listings */}
      {listings.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 py-20">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="eyebrow mb-3">Fresh on the exchange</p>
              <h2 className="text-4xl font-bold">Latest media</h2>
            </div>
            <Link href="/marketplace" className="btn-ghost">
              See all
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((l) => (
              <ListingCard key={l.id} l={l} />
            ))}
          </div>
        </section>
      )}

      {/* Owner CTA */}
      <section className="mx-auto max-w-7xl px-5 pt-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-signal p-10 text-white md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl font-bold">Own media? Fill it.</h2>
            <p className="mt-2 max-w-lg text-white/85">List your billboards, airtime or pages, and get matched to live campaign briefs. Free to list.</p>
          </div>
          <Link href="/signup?role=owner" className="btn bg-white px-6 py-3 text-base text-ink hover:bg-paper">
            List your media
          </Link>
        </div>
      </section>
    </>
  );
}
