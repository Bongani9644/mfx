"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { back, friendly, optNum, optStr, str } from "@/lib/actions-util";

const safeName = (n: string) => n.toLowerCase().replace(/[^a-z0-9.]+/g, "-").slice(-60);

export async function saveCompany(fd: FormData) {
  const { supabase, owner } = await requireOwner();
  const { error } = await supabase
    .from("media_owners")
    .update({
      company_name: str(fd, "company_name"),
      registration_number: optStr(fd, "registration_number"),
      description: optStr(fd, "description"),
      website: optStr(fd, "website"),
    })
    .eq("id", owner.id);
  if (error) back("/owner/profile", "error", friendly(error));
  back("/owner/profile", "notice", "Company profile saved.");
}

export async function uploadVerificationDoc(fd: FormData) {
  const { supabase, user, owner } = await requireOwner();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) back("/owner/profile", "error", "Choose a file to upload.");
  if (file.size > 8 * 1024 * 1024) back("/owner/profile", "error", "Files must be under 8 MB.");
  const path = `${user.id}/${Date.now()}-${safeName(file.name)}`;
  const up = await supabase.storage.from("verification-docs").upload(path, file, { contentType: file.type });
  if (up.error) back("/owner/profile", "error", friendly(up.error));
  const { error } = await supabase.from("verification_documents").insert({ owner_id: owner.id, doc_type: str(fd, "doc_type") || "Other", storage_path: path });
  if (error) back("/owner/profile", "error", friendly(error));
  back("/owner/profile", "notice", "Document uploaded.");
}

export async function submitForVerification() {
  const { supabase, owner } = await requireOwner();
  const { count } = await supabase.from("verification_documents").select("id", { count: "exact", head: true }).eq("owner_id", owner.id);
  if (!count) back("/owner/profile", "error", "Upload at least one document before submitting.");
  const { error } = await supabase.from("media_owners").update({ verification_status: "pending" }).eq("id", owner.id);
  if (error) back("/owner/profile", "error", friendly(error));
  back("/owner/profile", "notice", "Submitted. MFX will review your documents and let you know.");
}

function listingPayload(fd: FormData) {
  const specs: Record<string, string> = {};
  const keys = fd.getAll("spec_key");
  const vals = fd.getAll("spec_val");
  keys.forEach((k, i) => {
    const key = String(k).trim();
    const val = String(vals[i] ?? "").trim();
    if (key && val) specs[key] = val;
  });
  return {
    title: str(fd, "title"),
    media_type: str(fd, "media_type"),
    description: optStr(fd, "description"),
    province: optStr(fd, "province"),
    city: optStr(fd, "city"),
    location_text: optStr(fd, "location_text"),
    audience_reach: optNum(fd, "audience_reach"),
    price: optNum(fd, "price"),
    price_unit: str(fd, "price_unit") || "per_week",
    min_units: Math.max(1, optNum(fd, "min_units") ?? 1),
    capacity: Math.max(0, optNum(fd, "capacity") ?? 1),
    specs,
  };
}

async function uploadImages(supabase: Awaited<ReturnType<typeof requireOwner>>["supabase"], userId: string, fd: FormData) {
  const paths: string[] = [];
  for (const f of fd.getAll("images")) {
    if (f instanceof File && f.size > 0) {
      if (!f.type.startsWith("image/")) continue;
      const path = `${userId}/${Date.now()}-${safeName(f.name)}`;
      const { error } = await supabase.storage.from("listing-images").upload(path, f, { contentType: f.type });
      if (!error) paths.push(path);
    }
  }
  return paths;
}

export async function createListing(fd: FormData) {
  const { supabase, user, owner } = await requireOwner();
  const payload = listingPayload(fd);
  if (!payload.title || !payload.media_type || !payload.price) back("/owner/listings/new", "error", "Title, media type and price are required.");
  const images = await uploadImages(supabase, user.id, fd);
  const submit = str(fd, "intent") === "submit";
  const { data, error } = await supabase
    .from("listings")
    .insert({ ...payload, owner_id: owner.id, image_paths: images, status: submit ? "pending_review" : "draft" })
    .select("id")
    .single();
  if (error) back("/owner/listings/new", "error", friendly(error));
  redirect(`/owner/listings/${data.id}?notice=${encodeURIComponent(submit ? "Submitted to MFX for review." : "Draft saved.")}`);
}

export async function updateListing(fd: FormData) {
  const { supabase, user } = await requireOwner();
  const id = str(fd, "id");
  const payload = listingPayload(fd);
  const { data: existing } = await supabase.from("listings").select("image_paths, status").eq("id", id).single();
  if (!existing) back("/owner/listings", "error", "Listing not found.");
  const keep = fd.getAll("keep_image").map(String);
  const images = [...(existing.image_paths as string[]).filter((p) => keep.includes(p)), ...(await uploadImages(supabase, user.id, fd))];
  const intent = str(fd, "intent");
  const status = intent === "submit" ? "pending_review" : existing.status;
  const { error } = await supabase.from("listings").update({ ...payload, image_paths: images, status }).eq("id", id);
  if (error) back(`/owner/listings/${id}`, "error", friendly(error));
  revalidatePath("/marketplace");
  back(`/owner/listings/${id}`, "notice", intent === "submit" ? "Submitted to MFX for review." : "Listing saved.");
}

export async function setListingStatus(fd: FormData) {
  const { supabase } = await requireOwner();
  const id = str(fd, "id");
  const { error } = await supabase.from("listings").update({ status: str(fd, "status") }).eq("id", id);
  if (error) back(`/owner/listings/${id}`, "error", friendly(error));
  revalidatePath("/marketplace");
  back(`/owner/listings/${id}`, "notice", "Status updated.");
}

export async function deleteListing(fd: FormData) {
  const { supabase } = await requireOwner();
  const { error } = await supabase.from("listings").delete().eq("id", str(fd, "id"));
  if (error) back("/owner/listings", "error", friendly(error));
  back("/owner/listings", "notice", "Listing deleted.");
}

export async function respondBooking(fd: FormData) {
  const { supabase } = await requireOwner();
  const id = str(fd, "id");
  const { error } = await supabase.rpc("respond_booking", { p_booking_id: id, p_accept: str(fd, "accept") === "1", p_note: optStr(fd, "note") });
  if (error) back(`/bookings/${id}`, "error", friendly(error));
  back(`/bookings/${id}`, "notice", str(fd, "accept") === "1" ? "Booking accepted." : "Booking declined.");
}

export async function completeBooking(fd: FormData) {
  const { supabase } = await requireOwner();
  const id = str(fd, "id");
  const { error } = await supabase.rpc("complete_booking", { p_booking_id: id });
  if (error) back(`/bookings/${id}`, "error", friendly(error));
  back(`/bookings/${id}`, "notice", "Marked as completed.");
}

export async function submitProposal(fd: FormData) {
  const { supabase } = await requireOwner();
  const briefId = str(fd, "brief_id");
  const total = optNum(fd, "total_price");
  if (!total) back(`/owner/briefs/${briefId}`, "error", "Enter your total price.");
  const { data, error } = await supabase.rpc("submit_proposal", {
    p_brief_id: briefId,
    p_listing_ids: fd.getAll("listing_ids").map(String),
    p_message: str(fd, "message"),
    p_total: total,
  });
  if (error) back(`/owner/briefs/${briefId}`, "error", friendly(error));
  redirect(`/proposals/${data}?notice=${encodeURIComponent("Proposal sent to the advertiser.")}`);
}

export async function withdrawProposal(fd: FormData) {
  const { supabase } = await requireOwner();
  const id = str(fd, "id");
  const { error } = await supabase.rpc("set_proposal_status", { p_proposal_id: id, p_status: "withdrawn" });
  if (error) back(`/proposals/${id}`, "error", friendly(error));
  back(`/proposals/${id}`, "notice", "Proposal withdrawn.");
}

export async function addBlackout(fd: FormData) {
  const { supabase } = await requireOwner();
  const id = str(fd, "listing_id");
  const start = str(fd, "start_date");
  const end = str(fd, "end_date") || start;
  if (!start) back(`/owner/listings/${id}#availability`, "error", "Choose the first unavailable date.");
  const { error } = await supabase.from("listing_blackouts").insert({ listing_id: id, start_date: start, end_date: end });
  if (error) back(`/owner/listings/${id}`, "error", friendly(error));
  back(`/owner/listings/${id}`, "notice", "Dates blocked.");
}

export async function removeBlackout(fd: FormData) {
  const { supabase } = await requireOwner();
  const id = str(fd, "listing_id");
  const { error } = await supabase.from("listing_blackouts").delete().eq("id", str(fd, "id"));
  if (error) back(`/owner/listings/${id}`, "error", friendly(error));
  back(`/owner/listings/${id}`, "notice", "Dates unblocked.");
}
