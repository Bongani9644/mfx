import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { MediaOwner, Profile, UserRole } from "./types";

export async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null as Profile | null };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return { supabase, user, profile: profile as Profile | null };
}

export async function requireRole(...roles: UserRole[]) {
  const s = await getSession();
  if (!s.user || !s.profile) redirect("/login");
  if (roles.length && !roles.includes(s.profile.role)) redirect(homeFor(s.profile.role));
  return s as { supabase: typeof s.supabase; user: NonNullable<typeof s.user>; profile: Profile };
}

export async function requireOwner() {
  const s = await requireRole("owner");
  const { data: owner } = await s.supabase.from("media_owners").select("*").eq("profile_id", s.user.id).single();
  if (!owner) redirect("/");
  return { ...s, owner: owner as MediaOwner };
}

export function homeFor(role: UserRole) {
  return role === "admin" ? "/admin" : role === "owner" ? "/owner" : "/dashboard";
}
