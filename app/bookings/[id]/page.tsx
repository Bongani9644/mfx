import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession, homeFor } from "@/lib/auth";
import { date, mediaLabel, money, unitShort } from "@/lib/format";
import type { Booking, Message } from "@/lib/types";
import Thread from "@/components/Thread";
import { Flash, Status, one, type SP } from "@/components/ui";
import { cancelBooking } from "@/app/dashboard/actions";
import { completeBooking, respondBooking } from "@/app/owner/actions";

export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user, profile } = await getSession();
  if (!user || !profile) redirect("/login");

  const { data } = await supabase
    .from("bookings")
    .select("*, listings(id, title, media_type, price_unit, city), media_owners(company_name, profile_id)")
    .eq("id", id)
    .single();
  if (!data) notFound();
  const b = data as Booking & { media_owners: { company_name: string; profile_id: string } | null };
  const isBuyer = b.buyer_id === user.id;
  const isOwner = b.media_owners?.profile_id === user.id;
  const isAdmin = profile.role === "admin";

  // Commission is only ever fetched for the owner and admins. RLS also blocks buyers.
  const fin = isOwner || isAdmin ? (await supabase.from("booking_financials").select("*").eq("booking_id", b.id).maybeSingle()).data : null;
  const { data: msgs } = await supabase.from("messages").select("*").eq("booking_id", b.id).order("created_at");

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <Link href={homeFor(profile.role)} className="text-sm text-muted hover:text-ink">← Back</Link>
      <div className="mb-6 mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Booking {b.reference}</p>
          <h1 className="text-3xl font-bold">{b.listings?.title ?? "Campaign brief award"}</h1>
          <p className="mt-1 text-muted">{isBuyer ? b.media_owners?.company_name : isOwner ? "Booking request from an advertiser" : b.media_owners?.company_name}</p>
        </div>
        <Status s={b.status} />
      </div>
      <Flash error={one(sp.error)} notice={one(sp.notice)} />

      <div className="card grid gap-5 p-6 sm:grid-cols-2 lg:grid-cols-4">
        <div><p className="label">Media</p><p className="font-medium">{b.listings ? mediaLabel(b.listings.media_type) : "Proposal"}</p></div>
        <div><p className="label">Dates</p><p className="font-medium">{date(b.start_date)} – {date(b.end_date)}</p></div>
        <div><p className="label">Quantity</p><p className="font-medium">{b.units} {b.listings ? unitShort(b.listings.price_unit) : "package"}{b.units > 1 ? "s" : ""}</p></div>
        <div><p className="label">Total {isBuyer ? "you pay" : "buyer pays"}</p><p className="font-display text-2xl font-bold">{money(b.total_price)}</p></div>
      </div>

      {fin && (
        <div className="card mt-4 grid gap-5 bg-paper p-6 sm:grid-cols-3">
          <div><p className="label">MFX service fee</p><p className="font-medium">{money(fin.commission_amount)} <span className="text-xs text-muted">({Math.round(Number(fin.commission_rate) * 100)}%)</span></p></div>
          <div><p className="label">{isOwner ? "Your payout" : "Owner payout"}</p><p className="font-display text-2xl font-bold text-emerald-800">{money(fin.owner_payout)}</p></div>
          <div className="text-xs text-muted sm:self-center">Only visible to the media owner and MFX.</div>
        </div>
      )}

      {b.buyer_message && (
        <div className="card mt-4 p-6">
          <p className="label">Note from the advertiser</p>
          <p className="whitespace-pre-line text-sm">{b.buyer_message}</p>
        </div>
      )}
      {b.owner_response && (
        <div className="card mt-4 p-6">
          <p className="label">Response from the media owner</p>
          <p className="whitespace-pre-line text-sm">{b.owner_response}</p>
        </div>
      )}

      {(isOwner || isAdmin) && b.status === "requested" && (
        <form action={respondBooking} className="card mt-4 space-y-3 p-6">
          <input type="hidden" name="id" value={b.id} />
          <label className="label" htmlFor="note">Reply to the advertiser (optional)</label>
          <textarea id="note" name="note" rows={3} className="input" placeholder="Confirm availability, artwork deadlines, anything they need to know…" />
          <div className="flex gap-2">
            <button name="accept" value="1" className="btn-primary">Accept booking</button>
            <button name="accept" value="0" className="btn-ghost">Decline</button>
          </div>
        </form>
      )}
      {(isOwner || isAdmin) && b.status === "accepted" && (
        <form action={completeBooking} className="mt-4">
          <input type="hidden" name="id" value={b.id} />
          <button className="btn-dark">Mark campaign as completed</button>
        </form>
      )}
      {(isBuyer || isAdmin) && ["requested", "accepted"].includes(b.status) && (
        <form action={cancelBooking} className="mt-4">
          <input type="hidden" name="id" value={b.id} />
          <button className="text-sm font-semibold text-red-700 hover:underline">Cancel this booking</button>
        </form>
      )}

      <Thread messages={(msgs ?? []) as Message[]} me={user.id} bookingId={b.id} disabled={["cancelled", "declined"].includes(b.status)} />
    </div>
  );
}
