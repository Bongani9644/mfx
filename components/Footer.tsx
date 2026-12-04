import Link from "next/link";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="mt-24 bg-ink text-paper">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm text-paper/60">
            The Media &amp; Campaign Exchange. Every channel, verified owners, one transparent booking process from brief to flighting.
          </p>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold">Advertisers</p>
          <ul className="space-y-2 text-paper/60">
            <li><Link href="/marketplace" className="hover:text-paper">Browse media</Link></li>
            <li><Link href="/dashboard/briefs/new" className="hover:text-paper">Post a campaign brief</Link></li>
            <li><Link href="/signup" className="hover:text-paper">Create an account</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold">Media owners</p>
          <ul className="space-y-2 text-paper/60">
            <li><Link href="/for-media-owners" className="hover:text-paper">Why list on MFX</Link></li>
            <li><Link href="/signup?role=owner" className="hover:text-paper">List your media</Link></li>
            <li><a href="mailto:bongani@purplewire.co.za" className="hover:text-paper">Contact us</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-5 text-center text-xs text-paper/40">© {new Date().getFullYear()} MFX — Media &amp; Campaign Exchange</div>
    </footer>
  );
}
