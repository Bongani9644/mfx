export type UserRole = "buyer" | "owner" | "admin";
export type VerificationStatus = "unsubmitted" | "pending" | "verified" | "rejected";
export type MediaType = "billboard" | "digital_billboard" | "radio" | "tv" | "print" | "transit" | "online" | "other";
export type PriceUnit = "per_day" | "per_week" | "per_month" | "per_spot" | "per_insertion" | "per_campaign";
export type ListingStatus = "draft" | "pending_review" | "published" | "paused" | "rejected";
export type BookingStatus = "requested" | "accepted" | "declined" | "cancelled" | "completed";
export type BriefStatus = "open" | "closed" | "awarded" | "cancelled";
export type ProposalStatus = "submitted" | "shortlisted" | "accepted" | "rejected" | "withdrawn";

export interface Profile {
  id: string;
  full_name: string;
  company: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
}

export interface MediaOwner {
  id: string;
  profile_id: string;
  company_name: string;
  registration_number: string | null;
  description: string | null;
  website: string | null;
  verification_status: VerificationStatus;
  verification_notes: string | null;
  verified_at: string | null;
  created_at: string;
}

export interface Listing {
  id: string;
  owner_id: string;
  title: string;
  media_type: MediaType;
  description: string | null;
  province: string | null;
  city: string | null;
  location_text: string | null;
  audience_reach: number | null;
  price: number;
  price_unit: PriceUnit;
  min_units: number;
  capacity: number;
  specs: Record<string, string>;
  image_paths: string[];
  status: ListingStatus;
  review_notes: string | null;
  approved_at: string | null;
  created_at: string;
  media_owners?: Pick<MediaOwner, "company_name" | "verification_status"> | null;
}

export interface Booking {
  id: string;
  reference: string;
  listing_id: string | null;
  proposal_id: string | null;
  buyer_id: string;
  owner_id: string;
  start_date: string | null;
  end_date: string | null;
  units: number;
  unit_price: number | null;
  total_price: number;
  status: BookingStatus;
  buyer_message: string | null;
  owner_response: string | null;
  created_at: string;
  listings?: Pick<Listing, "id" | "title" | "media_type" | "price_unit" | "city"> | null;
  media_owners?: Pick<MediaOwner, "company_name"> | null;
}

export interface Brief {
  id: string;
  buyer_id: string;
  title: string;
  objective: string | null;
  description: string;
  media_types: MediaType[];
  target_regions: string[];
  budget_min: number | null;
  budget_max: number | null;
  start_date: string | null;
  end_date: string | null;
  proposals_close_at: string | null;
  status: BriefStatus;
  created_at: string;
}

export interface Proposal {
  id: string;
  brief_id: string;
  owner_id: string;
  listing_ids: string[];
  message: string;
  total_price: number;
  status: ProposalStatus;
  created_at: string;
  media_owners?: Pick<MediaOwner, "company_name" | "verification_status"> | null;
}

export interface Message {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
}
