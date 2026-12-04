import { SUPABASE_URL } from "./supabase/config";
import type { BookingStatus, BriefStatus, ListingStatus, MediaType, PriceUnit, ProposalStatus, VerificationStatus } from "./types";

export const MEDIA_TYPES: { value: MediaType; label: string; blurb: string }[] = [
  { value: "billboard", label: "Billboards", blurb: "Static roadside and street furniture" },
  { value: "digital_billboard", label: "Digital screens", blurb: "DOOH screens and LED boards" },
  { value: "radio", label: "Radio", blurb: "Spots, live reads and sponsorships" },
  { value: "tv", label: "TV", blurb: "Spots, sponsorships and integrations" },
  { value: "print", label: "Print", blurb: "Newspapers, magazines and inserts" },
  { value: "transit", label: "Transit", blurb: "Taxis, buses, trains and airports" },
  { value: "online", label: "Online", blurb: "Sites, newsletters and social" },
  { value: "other", label: "Other", blurb: "Activations, venues and more" },
];

export const mediaLabel = (t: MediaType) => MEDIA_TYPES.find((m) => m.value === t)?.label ?? t;

export const PRICE_UNITS: { value: PriceUnit; label: string; short: string }[] = [
  { value: "per_day", label: "Per day", short: "day" },
  { value: "per_week", label: "Per week", short: "week" },
  { value: "per_month", label: "Per month", short: "month" },
  { value: "per_spot", label: "Per spot / flighting", short: "spot" },
  { value: "per_insertion", label: "Per insertion", short: "insertion" },
  { value: "per_campaign", label: "Per campaign", short: "campaign" },
];

export const unitShort = (u: PriceUnit) => PRICE_UNITS.find((p) => p.value === u)?.short ?? u;

export const PROVINCES = [
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Limpopo",
  "Mpumalanga",
  "North West",
  "Northern Cape",
  "National",
];

const zar = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 });
export const money = (n: number | null | undefined) => (n == null ? "—" : zar.format(Number(n)));

export const date = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const number = (n: number | null | undefined) => (n == null ? "—" : new Intl.NumberFormat("en-ZA").format(n));

type AnyStatus = BookingStatus | BriefStatus | ListingStatus | ProposalStatus | VerificationStatus;

const STATUS_STYLE: Record<string, string> = {
  requested: "bg-amber-100 text-amber-900",
  accepted: "bg-emerald-100 text-emerald-900",
  completed: "bg-ink text-paper",
  declined: "bg-stone-200 text-stone-700",
  cancelled: "bg-stone-200 text-stone-700",
  open: "bg-emerald-100 text-emerald-900",
  closed: "bg-stone-200 text-stone-700",
  awarded: "bg-ink text-paper",
  draft: "bg-stone-200 text-stone-700",
  pending_review: "bg-amber-100 text-amber-900",
  pending: "bg-amber-100 text-amber-900",
  published: "bg-emerald-100 text-emerald-900",
  verified: "bg-emerald-100 text-emerald-900",
  paused: "bg-stone-200 text-stone-700",
  rejected: "bg-red-100 text-red-900",
  unsubmitted: "bg-stone-200 text-stone-700",
  submitted: "bg-sky-100 text-sky-900",
  shortlisted: "bg-violet-100 text-violet-900",
  withdrawn: "bg-stone-200 text-stone-700",
};

export const statusLabel = (s: AnyStatus) =>
  ({ pending_review: "In review", unsubmitted: "Not submitted" } as Record<string, string>)[s] ??
  s.charAt(0).toUpperCase() + s.slice(1);

export const statusClass = (s: AnyStatus) => STATUS_STYLE[s] ?? "bg-stone-200 text-stone-700";

export function publicImageUrl(path: string) {
  return `${SUPABASE_URL}/storage/v1/object/public/listing-images/${path}`;
}
