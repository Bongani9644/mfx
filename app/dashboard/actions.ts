"use server";

import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { back, friendly, optNum, optStr, str } from "@/lib/actions-util";

export async function createBrief(fd: FormData) {
  const { supabase, user } = await requireRole("buyer");
  const title = str(fd, "title");
  const description = str(fd, "description");
  if (!title || !description) back("/dashboard/briefs/new", "error", "Give your brief a title and a description.");
  const closes = optStr(fd, "proposals_close_at");
  const { data, error } = await supabase
    .from("campaign_briefs")
    .insert({
      buyer_id: user.id,
      title,
      objective: optStr(fd, "objective"),
      description,
      media_types: fd.getAll("media_types").map(String),
      target_regions: fd.getAll("target_regions").map(String),
      budget_min: optNum(fd, "budget_min"),
      budget_max: optNum(fd, "budget_max"),
      start_date: optStr(fd, "start_date"),
      end_date: optStr(fd, "end_date"),
      proposals_close_at: closes ? `${closes}T23:59:59+02:00` : null,
    })
    .select("id")
    .single();
  if (error) back("/dashboard/briefs/new", "error", friendly(error));
  redirect(`/dashboard/briefs/${data.id}?notice=${encodeURIComponent("Brief published. Verified media owners can now send proposals.")}`);
}

export async function setBriefStatus(fd: FormData) {
  const { supabase } = await requireRole("buyer");
  const id = str(fd, "id");
  const status = str(fd, "status");
  if (!["open", "closed", "cancelled"].includes(status)) back(`/dashboard/briefs/${id}`, "error", "Invalid status.");
  const { error } = await supabase.from("campaign_briefs").update({ status }).eq("id", id).in("status", ["open", "closed"]);
  if (error) back(`/dashboard/briefs/${id}`, "error", friendly(error));
  back(`/dashboard/briefs/${id}`, "notice", status === "open" ? "Brief re-opened." : status === "closed" ? "Brief closed to new proposals." : "Brief cancelled.");
}

export async function setProposalStatus(fd: FormData) {
  const { supabase } = await requireRole("buyer", "admin");
  const id = str(fd, "id");
  const status = str(fd, "status");
  const returnTo = str(fd, "return_to") || `/proposals/${id}`;
  const { data, error } = await supabase.rpc("set_proposal_status", { p_proposal_id: id, p_status: status });
  if (error) back(returnTo, "error", friendly(error));
  if (status === "accepted" && data) redirect(`/bookings/${data}?notice=${encodeURIComponent("Proposal accepted. Your booking is confirmed.")}`);
  back(returnTo, "notice", status === "shortlisted" ? "Added to your shortlist." : status === "rejected" ? "Proposal declined." : "Updated.");
}

export async function cancelBooking(fd: FormData) {
  const { supabase } = await requireRole("buyer", "admin");
  const id = str(fd, "id");
  const { error } = await supabase.rpc("cancel_booking", { p_booking_id: id });
  if (error) back(`/bookings/${id}`, "error", friendly(error));
  back(`/bookings/${id}`, "notice", "Booking cancelled.");
}

/** Shared by buyers, owners and admins on booking and proposal threads. */
export async function sendMessage(fd: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const bookingId = optStr(fd, "booking_id");
  const proposalId = optStr(fd, "proposal_id");
  const path = bookingId ? `/bookings/${bookingId}` : `/proposals/${proposalId}`;
  const body = str(fd, "body");
  if (!body) back(path, "error", "Write a message first.");
  const { error } = await supabase.from("messages").insert({ booking_id: bookingId, proposal_id: proposalId, sender_id: user.id, body });
  if (error) back(path, "error", friendly(error));
  redirect(`${path}#messages`);
}
