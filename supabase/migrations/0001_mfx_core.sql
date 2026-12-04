-- MFX (Media & Campaign Exchange) core schema
-- Every table is protected by row level security. Bookings, proposals and the MFX
-- commission can only be changed through the workflow functions below.

-- ---------- Types ----------
create type public.user_role as enum ('buyer', 'owner', 'admin');
create type public.verification_status as enum ('unsubmitted', 'pending', 'verified', 'rejected');
create type public.media_type as enum ('billboard', 'digital_billboard', 'radio', 'tv', 'print', 'transit', 'online', 'other');
create type public.price_unit as enum ('per_day', 'per_week', 'per_month', 'per_spot', 'per_insertion', 'per_campaign');
create type public.listing_status as enum ('draft', 'pending_review', 'published', 'paused', 'rejected');
create type public.booking_status as enum ('requested', 'accepted', 'declined', 'cancelled', 'completed');
create type public.brief_status as enum ('open', 'closed', 'awarded', 'cancelled');
create type public.proposal_status as enum ('submitted', 'shortlisted', 'accepted', 'rejected', 'withdrawn');

-- ---------- Profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  company text,
  phone text,
  role public.user_role not null default 'buyer',
  created_at timestamptz not null default now()
);

-- ---------- Media owners ----------
create table public.media_owners (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  company_name text not null,
  registration_number text,
  description text,
  website text,
  verification_status public.verification_status not null default 'unsubmitted',
  verification_notes text,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.verification_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.media_owners(id) on delete cascade,
  doc_type text not null,
  storage_path text not null,
  uploaded_at timestamptz not null default now()
);

-- ---------- Listings ----------
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.media_owners(id) on delete cascade,
  title text not null,
  media_type public.media_type not null,
  description text,
  province text,
  city text,
  location_text text,
  audience_reach integer,
  price numeric(12,2) not null check (price > 0),  -- the all-in price the buyer pays
  price_unit public.price_unit not null default 'per_week',
  min_units integer not null default 1 check (min_units >= 1),
  specs jsonb not null default '{}'::jsonb,
  image_paths text[] not null default '{}',
  status public.listing_status not null default 'draft',
  review_notes text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_status_type_idx on public.listings(status, media_type);
create index listings_owner_idx on public.listings(owner_id);

-- ---------- Campaign briefs & proposals ----------
create table public.campaign_briefs (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  objective text,
  description text not null,
  media_types public.media_type[] not null default '{}',
  target_regions text[] not null default '{}',
  budget_min numeric(12,2),
  budget_max numeric(12,2),
  start_date date,
  end_date date,
  proposals_close_at timestamptz,
  status public.brief_status not null default 'open',
  created_at timestamptz not null default now()
);
create index briefs_status_idx on public.campaign_briefs(status);
create index briefs_buyer_idx on public.campaign_briefs(buyer_id);

create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  brief_id uuid not null references public.campaign_briefs(id) on delete cascade,
  owner_id uuid not null references public.media_owners(id) on delete cascade,
  listing_ids uuid[] not null default '{}',
  message text not null,
  total_price numeric(12,2) not null check (total_price > 0),
  status public.proposal_status not null default 'submitted',
  created_at timestamptz not null default now(),
  unique (brief_id, owner_id)
);
create index proposals_owner_idx on public.proposals(owner_id);

-- ---------- Bookings ----------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('MFX-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  listing_id uuid references public.listings(id) on delete set null,
  proposal_id uuid references public.proposals(id) on delete set null,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  owner_id uuid not null references public.media_owners(id) on delete cascade,
  start_date date,
  end_date date,
  units integer not null default 1 check (units >= 1),
  unit_price numeric(12,2),
  total_price numeric(12,2) not null,
  status public.booking_status not null default 'requested',
  buyer_message text,
  owner_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bookings_buyer_idx on public.bookings(buyer_id);
create index bookings_owner_idx on public.bookings(owner_id);
create index bookings_listing_idx on public.bookings(listing_id);
create index bookings_proposal_idx on public.bookings(proposal_id);

-- MFX commission: never visible to buyers. Only the media owner and admins can read it.
create table public.booking_financials (
  booking_id uuid primary key references public.bookings(id) on delete cascade,
  commission_rate numeric(5,4) not null,
  commission_amount numeric(12,2) not null,
  owner_payout numeric(12,2) not null
);

create table public.platform_settings (
  key text primary key,
  value jsonb not null
);
insert into public.platform_settings(key, value) values ('commission_rate', '0.15');

-- ---------- On-platform messaging ----------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete cascade,
  proposal_id uuid references public.proposals(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  check ((booking_id is not null) <> (proposal_id is not null))
);
create index messages_booking_idx on public.messages(booking_id);
create index messages_proposal_idx on public.messages(proposal_id);
create index messages_sender_idx on public.messages(sender_id);
create index vdocs_owner_idx on public.verification_documents(owner_id);

-- ========== Helper functions ==========
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.my_owner_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.media_owners where profile_id = auth.uid();
$$;

create or replace function public.i_am_verified_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.media_owners where profile_id = auth.uid() and verification_status = 'verified');
$$;

-- Helpers that break RLS recursion between briefs and proposals
create or replace function public.i_proposed_on(p_brief uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.proposals where brief_id = p_brief and owner_id = public.my_owner_id());
$$;
create or replace function public.i_own_brief(p_brief uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.campaign_briefs where id = p_brief and buyer_id = auth.uid());
$$;

-- ========== Triggers ==========
-- New sign-up -> profile. Only buyer/owner can be self-selected; admin is granted manually.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.user_role;
begin
  r := case when new.raw_user_meta_data->>'role' = 'owner' then 'owner'::public.user_role else 'buyer'::public.user_role end;
  insert into public.profiles(id, full_name, company, phone, role)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', ''),
          new.raw_user_meta_data->>'company',
          new.raw_user_meta_data->>'phone',
          r);
  if r = 'owner' then
    insert into public.media_owners(profile_id, company_name)
    values (new.id, coalesce(nullif(new.raw_user_meta_data->>'company', ''), coalesce(new.raw_user_meta_data->>'full_name', 'Media owner')));
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users cannot change their own role.
create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role <> old.role and not public.is_admin() and auth.uid() is not null then
    raise exception 'Role changes need an administrator';
  end if;
  return new;
end $$;
create trigger guard_profile_update before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Owners can submit for verification but only admins can verify/reject.
create or replace function public.guard_owner_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if not public.is_admin() then
    if new.verification_status <> old.verification_status
       and not (new.verification_status = 'pending' and old.verification_status in ('unsubmitted', 'rejected')) then
      raise exception 'Only MFX can change verification status';
    end if;
    new.verified_at := old.verified_at;
    new.verification_notes := old.verification_notes;
    new.profile_id := old.profile_id;
  elsif new.verification_status = 'verified' and old.verification_status <> 'verified' then
    new.verified_at := now();
  end if;
  return new;
end $$;
create trigger guard_owner_update before update on public.media_owners
  for each row execute function public.guard_owner_update();

-- Listing moderation: owners submit, MFX approves. Once approved, owners may pause/unpause.
create or replace function public.guard_listing_write() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if public.is_admin() or auth.uid() is null then
    if new.status = 'published' and new.approved_at is null then new.approved_at := now(); end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.approved_at := null;
    new.review_notes := null;
    if new.status not in ('draft', 'pending_review') then new.status := 'draft'; end if;
    return new;
  end if;
  new.approved_at := old.approved_at;
  new.review_notes := old.review_notes;
  new.owner_id := old.owner_id;
  if new.status = 'rejected' and old.status <> 'rejected' then
    raise exception 'Only MFX can reject a listing';
  end if;
  if new.status = 'published' and old.status <> 'published' and old.approved_at is null then
    raise exception 'Listing must be approved by MFX before it can be published';
  end if;
  -- Material edits to a live or paused listing send it back for review
  if old.status in ('published', 'paused')
     and (new.price <> old.price or new.title <> old.title or new.media_type <> old.media_type) then
    new.status := 'pending_review';
    new.approved_at := null;
  end if;
  return new;
end $$;
create trigger guard_listing_write before insert or update on public.listings
  for each row execute function public.guard_listing_write();

-- Mask phone numbers & email addresses in messages to keep deals on-platform.
create or replace function public.mask_contact_details() returns trigger
language plpgsql set search_path = public as $$
begin
  new.body := regexp_replace(new.body, '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[contact hidden]', 'g');
  new.body := regexp_replace(new.body, '(\+?\d[\d\s().-]{7,}\d)', '[contact hidden]', 'g');
  return new;
end $$;
create trigger mask_messages before insert on public.messages
  for each row execute function public.mask_contact_details();

-- ========== Booking & proposal workflow (RPC) ==========
create or replace function public.commission_rate() returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce((select (value #>> '{}')::numeric from public.platform_settings where key = 'commission_rate'), 0.15);
$$;

create or replace function public.write_financials(b_id uuid, total numeric) returns void
language plpgsql security definer set search_path = public as $$
declare rate numeric := public.commission_rate();
begin
  insert into public.booking_financials(booking_id, commission_rate, commission_amount, owner_payout)
  values (b_id, rate, round(total * rate, 2), round(total - round(total * rate, 2), 2))
  on conflict (booking_id) do update
    set commission_rate = excluded.commission_rate,
        commission_amount = excluded.commission_amount,
        owner_payout = excluded.owner_payout;
end $$;

create or replace function public.request_booking(p_listing_id uuid, p_start date, p_end date, p_units integer, p_message text)
returns uuid language plpgsql security definer set search_path = public as $$
declare l public.listings; b_id uuid; total numeric;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  select * into l from public.listings where id = p_listing_id and status = 'published';
  if not found then raise exception 'Listing is not available'; end if;
  if l.owner_id = public.my_owner_id() then raise exception 'You cannot book your own listing'; end if;
  if p_units < l.min_units then raise exception 'Minimum booking is % units', l.min_units; end if;
  if p_end is not null and p_start is not null and p_end < p_start then raise exception 'End date is before start date'; end if;
  total := round(l.price * p_units, 2);
  insert into public.bookings(listing_id, buyer_id, owner_id, start_date, end_date, units, unit_price, total_price, buyer_message)
  values (l.id, auth.uid(), l.owner_id, p_start, p_end, p_units, l.price, total, p_message)
  returning id into b_id;
  perform public.write_financials(b_id, total);
  return b_id;
end $$;

create or replace function public.respond_booking(p_booking_id uuid, p_accept boolean, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id;
  if not found or (b.owner_id is distinct from public.my_owner_id() and not public.is_admin()) then raise exception 'Not allowed'; end if;
  if b.status <> 'requested' then raise exception 'This booking has already been answered'; end if;
  update public.bookings set status = case when p_accept then 'accepted'::public.booking_status else 'declined'::public.booking_status end,
         owner_response = p_note, updated_at = now()
   where id = p_booking_id;
end $$;

create or replace function public.cancel_booking(p_booking_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id;
  if not found or (b.buyer_id is distinct from auth.uid() and not public.is_admin()) then raise exception 'Not allowed'; end if;
  if b.status not in ('requested', 'accepted') then raise exception 'This booking cannot be cancelled'; end if;
  update public.bookings set status = 'cancelled', updated_at = now() where id = p_booking_id;
end $$;

create or replace function public.complete_booking(p_booking_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id;
  if not found or (b.owner_id is distinct from public.my_owner_id() and not public.is_admin()) then raise exception 'Not allowed'; end if;
  if b.status <> 'accepted' then raise exception 'Only accepted bookings can be completed'; end if;
  update public.bookings set status = 'completed', updated_at = now() where id = p_booking_id;
end $$;

create or replace function public.submit_proposal(p_brief_id uuid, p_listing_ids uuid[], p_message text, p_total numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare br public.campaign_briefs; oid uuid := public.my_owner_id(); p_id uuid;
begin
  if oid is null or not public.i_am_verified_owner() then raise exception 'Only verified media owners can submit proposals'; end if;
  select * into br from public.campaign_briefs where id = p_brief_id;
  if not found or br.status <> 'open' or (br.proposals_close_at is not null and br.proposals_close_at < now()) then
    raise exception 'This brief is no longer accepting proposals';
  end if;
  if exists (select 1 from unnest(coalesce(p_listing_ids, '{}')) x where not exists
             (select 1 from public.listings where id = x and owner_id = oid)) then
    raise exception 'You can only include your own listings';
  end if;
  insert into public.proposals(brief_id, owner_id, listing_ids, message, total_price)
  values (p_brief_id, oid, coalesce(p_listing_ids, '{}'), p_message, p_total)
  on conflict (brief_id, owner_id) do update
     set listing_ids = excluded.listing_ids, message = excluded.message,
         total_price = excluded.total_price, status = 'submitted', created_at = now()
     where public.proposals.status in ('submitted', 'shortlisted', 'withdrawn')
  returning id into p_id;
  if p_id is null then raise exception 'Your proposal can no longer be changed'; end if;
  return p_id;
end $$;

create or replace function public.set_proposal_status(p_proposal_id uuid, p_status public.proposal_status)
returns uuid language plpgsql security definer set search_path = public as $$
declare p public.proposals; br public.campaign_briefs; b_id uuid;
begin
  select * into p from public.proposals where id = p_proposal_id;
  if not found then raise exception 'Proposal not found'; end if;
  select * into br from public.campaign_briefs where id = p.brief_id;

  if p_status = 'withdrawn' then
    if p.owner_id is distinct from public.my_owner_id() then raise exception 'Not allowed'; end if;
    if p.status = 'accepted' then raise exception 'An accepted proposal cannot be withdrawn'; end if;
    update public.proposals set status = 'withdrawn' where id = p.id;
    return null;
  end if;

  if br.buyer_id is distinct from auth.uid() and not public.is_admin() then raise exception 'Not allowed'; end if;
  if br.status not in ('open', 'closed') then raise exception 'This brief has already been awarded or cancelled'; end if;
  if p.status = 'withdrawn' then raise exception 'This proposal was withdrawn'; end if;

  if p_status = 'accepted' then
    update public.proposals set status = 'accepted' where id = p.id;
    update public.proposals set status = 'rejected' where brief_id = br.id and id <> p.id and status in ('submitted', 'shortlisted');
    update public.campaign_briefs set status = 'awarded' where id = br.id;
    insert into public.bookings(proposal_id, listing_id, buyer_id, owner_id, start_date, end_date, units, unit_price, total_price, status, buyer_message)
    values (p.id, p.listing_ids[1], br.buyer_id, p.owner_id, br.start_date, br.end_date, 1, p.total_price, p.total_price, 'accepted',
            'Awarded from campaign brief: ' || br.title)
    returning id into b_id;
    perform public.write_financials(b_id, p.total_price);
    return b_id;
  elsif p_status in ('shortlisted', 'rejected', 'submitted') then
    update public.proposals set status = p_status where id = p.id;
    return null;
  else
    raise exception 'Unsupported status';
  end if;
end $$;

-- ========== Row level security ==========
alter table public.profiles enable row level security;
alter table public.media_owners enable row level security;
alter table public.verification_documents enable row level security;
alter table public.listings enable row level security;
alter table public.campaign_briefs enable row level security;
alter table public.proposals enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_financials enable row level security;
alter table public.platform_settings enable row level security;
alter table public.messages enable row level security;

-- profiles: you see yourself; admins see all. Contact details are never exposed to the other party.
create policy profiles_select on public.profiles for select using (id = (select auth.uid()) or public.is_admin());
create policy profiles_update on public.profiles for update using (id = (select auth.uid()) or public.is_admin());

-- media owners: verified owners are publicly visible (company profile only)
create policy owners_select on public.media_owners for select
  using (verification_status = 'verified' or profile_id = (select auth.uid()) or public.is_admin());
create policy owners_update on public.media_owners for update
  using (profile_id = (select auth.uid()) or public.is_admin());

-- verification documents: owner + admin
create policy vdocs_select on public.verification_documents for select
  using (owner_id = public.my_owner_id() or public.is_admin());
create policy vdocs_insert on public.verification_documents for insert
  with check (owner_id = public.my_owner_id());
create policy vdocs_delete on public.verification_documents for delete
  using (owner_id = public.my_owner_id() or public.is_admin());

-- listings
create policy listings_select on public.listings for select
  using (status = 'published' or owner_id = public.my_owner_id() or public.is_admin());
create policy listings_insert on public.listings for insert
  with check (owner_id = public.my_owner_id());
create policy listings_update on public.listings for update
  using (owner_id = public.my_owner_id() or public.is_admin());
create policy listings_delete on public.listings for delete
  using (owner_id = public.my_owner_id() or public.is_admin());

-- campaign briefs: buyer owns; verified owners can see open ones
create policy briefs_select on public.campaign_briefs for select
  using (buyer_id = (select auth.uid()) or public.is_admin()
         or (status = 'open' and public.i_am_verified_owner())
         or public.i_proposed_on(id));
create policy briefs_insert on public.campaign_briefs for insert
  with check (buyer_id = (select auth.uid()));
create policy briefs_update on public.campaign_briefs for update
  using (buyer_id = (select auth.uid()) or public.is_admin());

-- proposals: the submitting owner, the brief's buyer, admin. Writes via RPC only.
create policy proposals_select on public.proposals for select
  using (owner_id = public.my_owner_id() or public.is_admin()
         or public.i_own_brief(brief_id));

-- bookings: parties + admin. Writes via RPC only.
create policy bookings_select on public.bookings for select
  using (buyer_id = (select auth.uid()) or owner_id = public.my_owner_id() or public.is_admin());

-- commission: owner + admin only (never the buyer)
create policy financials_select on public.booking_financials for select
  using (public.is_admin() or exists (select 1 from public.bookings b where b.id = booking_id and b.owner_id = public.my_owner_id()));

-- settings: admin only
create policy settings_all on public.platform_settings for all using (public.is_admin()) with check (public.is_admin());

-- messages: parties to the booking/proposal
create or replace function public.can_access_thread(p_booking uuid, p_proposal uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
    or exists (select 1 from public.bookings b where b.id = p_booking
               and (b.buyer_id = auth.uid() or b.owner_id = public.my_owner_id()))
    or exists (select 1 from public.proposals p join public.campaign_briefs br on br.id = p.brief_id
               where p.id = p_proposal and (br.buyer_id = auth.uid() or p.owner_id = public.my_owner_id()));
$$;
create policy messages_select on public.messages for select using (public.can_access_thread(booking_id, proposal_id));
create policy messages_insert on public.messages for insert
  with check (sender_id = (select auth.uid()) and public.can_access_thread(booking_id, proposal_id));

-- Lock down: only RPCs mutate bookings/proposals/financials
revoke insert, update, delete on public.bookings, public.proposals, public.booking_financials from anon, authenticated;
revoke execute on function public.write_financials(uuid, numeric) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.request_booking(uuid, date, date, integer, text) from public, anon;
revoke execute on function public.respond_booking(uuid, boolean, text) from public, anon;
revoke execute on function public.cancel_booking(uuid) from public, anon;
revoke execute on function public.complete_booking(uuid) from public, anon;
revoke execute on function public.submit_proposal(uuid, uuid[], text, numeric) from public, anon;
revoke execute on function public.set_proposal_status(uuid, public.proposal_status) from public, anon;
grant execute on function public.request_booking(uuid, date, date, integer, text) to authenticated;
grant execute on function public.respond_booking(uuid, boolean, text) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.complete_booking(uuid) to authenticated;
grant execute on function public.submit_proposal(uuid, uuid[], text, numeric) to authenticated;
grant execute on function public.set_proposal_status(uuid, public.proposal_status) to authenticated;

-- ========== Storage ==========
insert into storage.buckets (id, name, public) values ('listing-images', 'listing-images', true) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('verification-docs', 'verification-docs', false) on conflict do nothing;

-- Files are stored under "<auth uid>/..."
create policy "listing images upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "listing images delete" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "verification docs upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "verification docs read" on storage.objects for select to authenticated
  using (bucket_id = 'verification-docs' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));
