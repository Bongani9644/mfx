export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="9" fill={light ? "#f5f3ee" : "#0e1116"} />
        <path d="M8 22V10l5 6 5-6v12" stroke={light ? "#0e1116" : "#f5f3ee"} strokeWidth="2.6" fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="23.5" cy="11" r="2.6" fill="#ff4f1f" />
      </svg>
      <span className={`font-display text-xl font-bold tracking-tight ${light ? "text-paper" : "text-ink"}`}>MFX</span>
    </span>
  );
}
