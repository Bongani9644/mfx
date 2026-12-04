"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { back, friendly, optStr, str } from "@/lib/actions-util";

export async function requestBooking(fd: FormData) {
  const supabase = await createClient();
  const listingId = str(fd, "listing_id");
  const { data, error } = await supabase.rpc("request_booking", {
    p_listing_id: listingId,
    p_start: optStr(fd, "start"),
    p_end: optStr(fd, "end"),
    p_units: Number(str(fd, "units")) || 1,
    p_message: optStr(fd, "message"),
  });
  if (error) back(`/listings/${listingId}`, "error", friendly(error));
  redirect(`/bookings/${data}?notice=${encodeURIComponent("Booking requested. The media owner has been notified.")}`);
}
