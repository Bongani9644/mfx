"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { back, friendly, optStr, str } from "@/lib/actions-util";

export async function reviewOwner(fd: FormData) {
  const { supabase } = await requireRole("admin");
  const id = str(fd, "id");
  const status = str(fd, "status");
  const { error } = await supabase.from("media_owners").update({ verification_status: status, verification_notes: optStr(fd, "notes") }).eq("id", id);
  if (error) back("/admin/owners", "error", friendly(error));
  back("/admin/owners", "notice", status === "verified" ? "Owner verified." : "Owner sent back with feedback.");
}

export async function reviewListing(fd: FormData) {
  const { supabase } = await requireRole("admin");
  const id = str(fd, "id");
  const status = str(fd, "status");
  const { error } = await supabase.from("listings").update({ status, review_notes: optStr(fd, "notes") }).eq("id", id);
  if (error) back("/admin/listings", "error", friendly(error));
  revalidatePath("/marketplace");
  revalidatePath("/");
  back("/admin/listings", "notice", status === "published" ? "Listing approved and live." : "Listing sent back to the owner.");
}

export async function saveCommission(fd: FormData) {
  const { supabase } = await requireRole("admin");
  const pct = Number(str(fd, "rate"));
  if (!Number.isFinite(pct) || pct < 0 || pct > 50) back("/admin/settings", "error", "Enter a percentage between 0 and 50.");
  const { error } = await supabase.from("platform_settings").upsert({ key: "commission_rate", value: pct / 100 });
  if (error) back("/admin/settings", "error", friendly(error));
  back("/admin/settings", "notice", `Commission set to ${pct}% for new bookings.`);
}
