import Link from "next/link";

export const metadata = { title: "For media owners" };

export default function ForOwners() {
  const points = [
    ["Free to list", "No listing fees or subscriptions. MFX earns only when you're booked."],
    ["Campaign briefs come to you", "See live briefs from advertisers and pitch for the ones that fit your inventory."],
    ["Verified means trusted", "The MFX verified badge tells buyers you're the real owner of the media you list."],
    ["Every channel welcome", "Billboards, digital screens, radio, TV, print, transit and online, all in one place."],
    ["One place to manage it", "Requests, proposals, bookings and conversations in a single dashboard."],
    ["Government-ready", "A clear, auditable process that public-sector buyers can rely on."],
  ];
  return (
    <div>
      <section className="bg-ink text-paper">
        <div className="mx-auto max-w-5xl px-5 py-20">
          <p className="eyebrow mb-4">For media owners</p>
          <h1 className="text-5xl font-bold leading-tight md:text-6xl">Put your inventory in front of every buyer looking for it.</h1>
          <Link href="/signup?role=owner" className="btn-primary mt-8 px-6 py-3 text-base">List your media</Link>
        </div>
      </section>
      <section className="mx-auto grid max-w-5xl gap-5 px-5 py-16 md:grid-cols-2">
        {points.map(([t, b]) => (
          <div key={t} className="card p-6">
            <p className="font-display text-lg font-bold">{t}</p>
            <p className="mt-1 text-sm text-muted">{b}</p>
          </div>
        ))}
      </section>
      <section className="mx-auto max-w-5xl px-5">
        <h2 className="text-3xl font-bold">How to get started</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {["Create your account and company profile", "Upload your company documents and proof of media ownership for verification", "Add your listings. MFX reviews each one and puts it live."].map((t, i) => (
            <li key={t} className="card p-6">
              <span className="font-display text-4xl font-bold text-signal">0{i + 1}</span>
              <p className="mt-3 text-sm">{t}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
