import Link from "next/link";
import Logo from "./Logo";
import { getSession, homeFor } from "@/lib/auth";
import { signOut } from "@/app/(auth)/actions";

export default async function Header() {
  const { profile } = await getSession();

  const nav = !profile
    ? [{ href: "/marketplace", label: "Browse media" }, { href: "/#how", label: "How it works" }, { href: "/for-media-owners", label: "For media owners" }]
    : profile.role === "owner"
      ? [{ href: "/owner", label: "Overview" }, { href: "/owner/listings", label: "Listings" }, { href: "/owner/bookings", label: "Bookings" }, { href: "/owner/briefs", label: "Briefs" }]
      : profile.role === "admin"
        ? [{ href: "/admin", label: "Overview" }, { href: "/admin/owners", label: "Owners" }, { href: "/admin/listings", label: "Listings" }, { href: "/admin/bookings", label: "Bookings" }, { href: "/admin/settings", label: "Settings" }]
        : [{ href: "/marketplace", label: "Browse media" }, { href: "/dashboard/briefs", label: "My briefs" }, { href: "/dashboard", label: "My bookings" }];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5">
        <Link href={profile ? homeFor(profile.role) : "/"} aria-label="MFX home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="text-ink-soft hover:text-signal">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {profile ? (
            <>
              <span className="hidden text-sm text-muted sm:inline">{profile.full_name || "Account"}</span>
              <form action={signOut}>
                <button className="btn-ghost btn-sm">Sign out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm">
                Sign in
              </Link>
              <Link href="/signup" className="btn-primary btn-sm">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
      <nav className="flex gap-5 overflow-x-auto border-t border-line px-5 py-2 text-sm md:hidden">
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className="whitespace-nowrap text-ink-soft">
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
