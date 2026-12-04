import Link from "next/link";
import type { Listing } from "@/lib/types";
import { mediaLabel, money, number, publicImageUrl, unitShort } from "@/lib/format";
import MediaGlyph from "./MediaGlyph";

export default function ListingCard({ l }: { l: Listing }) {
  const img = l.image_paths?.[0];
  return (
    <Link href={`/listings/${l.id}`} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative aspect-[16/10] overflow-hidden bg-ink">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={publicImageUrl(img)} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#2a2f38,#0e1116)]">
            <MediaGlyph type={l.media_type} className="h-14 w-14 text-paper/30" />
          </div>
        )}
        <span className="pill absolute left-3 top-3 bg-paper/95 text-ink">{mediaLabel(l.media_type)}</span>
      </div>
      <div className="p-4">
        <p className="line-clamp-1 font-display text-lg font-bold">{l.title}</p>
        <p className="mt-0.5 line-clamp-1 text-sm text-muted">
          {[l.city, l.province].filter(Boolean).join(", ") || "South Africa"}
          {l.media_owners?.company_name && <> · {l.media_owners.company_name}</>}
        </p>
        <div className="mt-3 flex items-end justify-between">
          <p>
            <span className="font-display text-xl font-bold">{money(l.price)}</span>
            <span className="text-sm text-muted"> / {unitShort(l.price_unit)}</span>
          </p>
          {l.audience_reach ? <p className="text-xs text-muted">{number(l.audience_reach)} reach</p> : null}
        </div>
      </div>
    </Link>
  );
}
