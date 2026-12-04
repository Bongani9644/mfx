import Link from "next/link";
import { signUp } from "../actions";
import { Flash, one, type SP } from "@/components/ui";

export const metadata = { title: "Create an account" };

export default async function SignupPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const role = one(sp.role) === "owner" ? "owner" : "buyer";
  return (
    <div className="mx-auto max-w-lg px-5 py-16">
      <p className="eyebrow mb-2">Join the exchange</p>
      <h1 className="mb-8 text-3xl font-bold">Create your MFX account</h1>
      <Flash error={one(sp.error)} notice={one(sp.notice)} />

      <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl bg-line/60 p-1.5 text-sm font-semibold">
        <Link href="/signup?role=buyer" className={`rounded-xl px-4 py-3 text-center ${role === "buyer" ? "bg-card shadow-sm" : "text-muted"}`}>
          I want to advertise
        </Link>
        <Link href="/signup?role=owner" className={`rounded-xl px-4 py-3 text-center ${role === "owner" ? "bg-card shadow-sm" : "text-muted"}`}>
          I own media
        </Link>
      </div>

      <form action={signUp} className="card space-y-4 p-6">
        <input type="hidden" name="role" value={role} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="full_name">Full name</label>
            <input id="full_name" name="full_name" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="company">{role === "owner" ? "Media company" : "Company / brand"}</label>
            <input id="company" name="company" required={role === "owner"} className="input" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="email">Work email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone</label>
          <input id="phone" name="phone" type="tel" className="input" />
          <p className="mt-1 text-xs text-muted">Only MFX sees this. It&apos;s never shown to other members.</p>
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" className="input" />
        </div>
        <button className="btn-primary w-full">{role === "owner" ? "Create media owner account" : "Create advertiser account"}</button>
        {role === "owner" && (
          <p className="text-center text-xs text-muted">Next you&apos;ll complete your company profile. MFX verifies every media owner before listings go live.</p>
        )}
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account? <Link href="/login" className="font-semibold text-ink underline">Sign in</Link>
      </p>
    </div>
  );
}
