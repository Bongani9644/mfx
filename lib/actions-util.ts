import { redirect } from "next/navigation";

/** Redirect back to a page with a flash message in the query string. */
export function back(path: string, kind: "error" | "notice", message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(message)}`);
}

export const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};

export const optStr = (fd: FormData, k: string) => str(fd, k) || null;

export const optNum = (fd: FormData, k: string) => {
  const v = str(fd, k).replace(/[\s,R]/g, "");
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Turn Postgres exception text into something a user can read. */
export function friendly(err: { message?: string } | null | undefined) {
  if (!err?.message) return "Something went wrong. Please try again.";
  return err.message.replace(/^.*?ERROR:\s*/, "");
}
