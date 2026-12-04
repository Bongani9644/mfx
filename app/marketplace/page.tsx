import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { MEDIA_TYPES, PROVINCES } from "@/lib/format";
import type { Listing } from "@/lib/types";
import ListingCard from "@/components/ListingCard";
import { Empty, one, type SP } from "@/components/ui";

export const metadata = { title: "Browse media" };

export default async function Marketplace({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const type = one(sp.type);
  const province = one(sp.province);
  const q = one(sp.q);
  const max = Number(one(sp.max)) || null;
  const sort = one(sp.sort) ?? "new";

  const supabase = await createClient();
  let query = supabase.from("listings").select("*, media_owners(company_name, verification_status)").eq("status", "published");
  if (type) query = query.eq("media_type", type);
  if (province) query = query.eq("province", province);
  if (max) query = query.lte("price", max);
  if (q) {
    const safe = q.replace(/[%,()]/g, " ");
    query = query.or(`title.ilike.%${safe}%,city.ilike.%${safe}%,location_text.ilike.%${safe}%,description.ilike.%${safe}%`);
  }
  query =
    sort === "price_asc"
      ? query.order("price", { ascending: true })
      : sort === "price_desc"
        ? query.order("price", { ascending: false })
        : sort === "reach"
          ? query.order("audience_reach", { ascending: false, nullsFirst: false })
          : query.order("created_at", { ascending: false });
  const { data } = await query.limit(60);
  const listings = (data ?? []) as Listing[];

  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { type, province, q, max: max ? String(max) : undefined, sort, ...patch };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    return `/marketplace?${p.toString()}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <p className="eyebrow mb-2">Marketplace</p>
      <h1 className="text-4xl font-bold">Browse media</h1>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link href={qs({ type: undefined })} className={`pill px-4 py-2 text-sm ${!type ? "bg-ink text-paper" : "bg-card ring-1 ring-line"}`}>
          All channels
        </Link>
        {MEDIA_TYPES.map((m) => (
          <Link key={m.value} href={qs({ type: m.value })} className={`pill px-4 py-2 text-sm ${type === m.value ? "bg-ink text-paper" : "bg-card ring-1 ring-line"}`}>
            {m.label}
          </Link>
        ))}
      </div>

      <form className="card mt-5 grid gap-3 p-4 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        {type && <input type="hidden" name="type" value={type} />}
        <input name="q" defaultValue={q} placeholder="Search by place, road, station or title…" className="input" />
        <select name="province" defaultValue={province ?? ""} className="input">
          <option value="">All regions</option>
          {PROVINCES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <input name="max" type="number" min={0} defaultValue={max ?? ""} placeholder="Max price (R)" className="input" />
        <select name="sort" defaultValue={sort} className="input">
          <option value="new">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="reach">Biggest reach</option>
        </select>
        <button className="btn-dark">Search</button>
      </form>

      <p className="mt-6 text-sm text-muted">{listings.length} listing{listings.length === 1 ? "" : "s"}</p>
      <div className="mt-3">
        {listings.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((l) => (
              <ListingCard key={l.id} l={l} />
            ))}
          </div>
        ) : (
          <Empty
            title="Nothing matches yet"
            body="Try widening your search, or post a campaign brief and let media owners come to you."
            href="/dashboard/briefs/new"
            cta="Post a campaign brief"
          />
        )}
      </div>
    </div>
  );
}
