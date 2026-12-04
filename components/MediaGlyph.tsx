import type { MediaType } from "@/lib/types";

const PATHS: Record<MediaType, string> = {
  billboard: "M3 4h18v10H3zM9 14v6M15 14v6",
  digital_billboard: "M3 4h18v12H3zM8 20h8M12 16v4M7 8l3 3 3-3 4 4",
  radio: "M4 9h16v11H4zM7 9l10-5M9 15a1 1 0 1 0 0-.01M14 13h3M14 16h3",
  tv: "M3 6h18v12H3zM8 2l4 4 4-4",
  print: "M5 3h11l3 3v15H5zM8 9h8M8 13h8M8 17h5",
  transit: "M5 4h14v12H5zM5 11h14M8 20l1-4M16 20l-1-4M8 14h.01M16 14h.01",
  online: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  other: "M12 3l2.5 6H21l-5 4 2 7-6-4-6 4 2-7-5-4h6.5z",
};

export default function MediaGlyph({ type, className }: { type: MediaType; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={PATHS[type]} />
    </svg>
  );
}
