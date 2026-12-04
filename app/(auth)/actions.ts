"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { back, friendly, str } from "@/lib/actions-util";
import { homeFor } from "@/lib/auth";
import type { UserRole } from "@/lib/types";

export async function signIn(fd: FormData) {
  const supabase = await createClient();
  const next = str(fd, "next");
  const { data, error } = await supabase.auth.signInWithPassword({ email: str(fd, "email"), password: str(fd, "password") });
  if (error) back(`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`, "error", "Email or password is incorrect.");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  redirect(next && next.startsWith("/") ? next : homeFor((profile?.role ?? "buyer") as UserRole));
}

export async function signUp(fd: FormData) {
  const supabase = await createClient();
  const role = str(fd, "role") === "owner" ? "owner" : "buyer";
  const password = str(fd, "password");
  if (password.length < 8) back(`/signup?role=${role}`, "error", "Use a password of at least 8 characters.");
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const { data, error } = await supabase.auth.signUp({
    email: str(fd, "email"),
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: { full_name: str(fd, "full_name"), company: str(fd, "company"), phone: str(fd, "phone"), role },
    },
  });
  if (error) back(`/signup?role=${role}`, "error", friendly(error));
  if (!data.session) back("/login", "notice", "Check your inbox to confirm your email address, then sign in.");
  redirect(role === "owner" ? "/owner/profile?notice=Welcome%20to%20MFX!%20Complete%20your%20company%20profile%20to%20get%20verified." : "/marketplace");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
