import Link from "next/link";
import { signIn } from "../actions";
import { Flash, one, type SP } from "@/components/ui";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <p className="eyebrow mb-2">Welcome back</p>
      <h1 className="mb-8 text-3xl font-bold">Sign in to MFX</h1>
      <Flash error={one(sp.error)} notice={one(sp.notice)} />
      <form action={signIn} className="card space-y-4 p-6">
        <input type="hidden" name="next" value={one(sp.next) ?? ""} />
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
        </div>
        <button className="btn-primary w-full">Sign in</button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        New to MFX? <Link href="/signup" className="font-semibold text-ink underline">Create an account</Link>
      </p>
    </div>
  );
}
