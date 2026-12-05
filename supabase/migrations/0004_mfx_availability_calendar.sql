-- Availability calendar: listing capacity, owner blackout dates, and double-booking protection.

-- Capacity: how many advertisers can run on the same day. 0 = unlimited (radio, TV, print, online).
alter table public.listings add column capacity integer not null default 1 check (capacity >= 0);
update public.listings set capacity = case media_type
  when 'digital_billboard' then 6
  when 'billboard' then 1
  when 'transit' then 1
  else 0 end;

create table public.listing_blackouts (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index blackouts_listing_idx on public.listing_blackouts(listing_id, start_date);
alter table public.listing_blackouts enable row level security;
create policy blackouts_select on public.listing_blackouts for select using (
  exists (select 1 from public.listings l where l.id = listing_id
          and (l.status = 'published' or l.owner_id = public.my_owner_id() or public.is_admin())));
create policy blackouts_insert on public.listing_blackouts for insert with check (
  exists (select 1 from public.listings l where l.id = listing_id and (l.owner_id = public.my_owner_id() or public.is_admin())));
create policy blackouts_delete on public.listing_blackouts for delete using (
  exists (select 1 from public.listings l where l.id = listing_id and (l.owner_id = public.my_owner_id() or public.is_admin())));

-- Day-by-day availability. Shows how full each day is without revealing who booked it.
create or replace function public.listing_calendar(p_listing uuid, p_from date, p_to date)
returns table(day date, booked integer, capacity integer, blocked boolean)
language sql stable security definer set search_path = public as $$
  select d::date,
         (select count(*)::int from public.bookings b
           where b.listing_id = l.id and b.status in ('accepted', 'completed')
             and d::date between b.start_date and coalesce(b.end_date, b.start_date)),
         l.capacity,
         exists (select 1 from public.listing_blackouts x where x.listing_id = l.id and d::date between x.start_date and x.end_date)
    from public.listings l, generate_series(p_from, least(p_to, p_from + 400), interval '1 day') d
   where l.id = p_listing
     and (l.status = 'published' or l.owner_id = public.my_owner_id() or public.is_admin());
$$;
grant execute on function public.listing_calendar(uuid, date, date) to anon, authenticated;

create or replace function public.assert_available(p_listing uuid, p_start date, p_end date, p_ignore_booking uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare cap int; clash date;
begin
  if exists (select 1 from public.listing_blackouts where listing_id = p_listing
             and start_date <= p_end and end_date >= p_start) then
    raise exception 'Some of those dates are blocked by the media owner. Please pick other dates.';
  end if;
  select capacity into cap from public.listings where id = p_listing;
  if cap > 0 then
    select d::date into clash
      from generate_series(p_start, p_end, interval '1 day') d
     where (select count(*) from public.bookings b
             where b.listing_id = p_listing and b.status in ('accepted', 'completed')
               and b.id is distinct from p_ignore_booking
               and d::date between b.start_date and coalesce(b.end_date, b.start_date)) >= cap
     limit 1;
    if clash is not null then
      raise exception 'This media is fully booked on %. Please pick other dates.', to_char(clash, 'DD Mon YYYY');
    end if;
  end if;
end $$;
revoke execute on function public.assert_available(uuid, date, date, uuid) from public, anon, authenticated;

create or replace function public.request_booking(p_listing_id uuid, p_start date, p_end date, p_units integer, p_message text)
returns uuid language plpgsql security definer set search_path = public as $$
declare l public.listings; b_id uuid; total numeric; v_end date;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  select * into l from public.listings where id = p_listing_id and status = 'published';
  if not found then raise exception 'Listing is not available'; end if;
  if l.owner_id = public.my_owner_id() then raise exception 'You cannot book your own listing'; end if;
  if p_start is null then raise exception 'Choose a start date'; end if;
  if p_start < current_date then raise exception 'The start date is in the past'; end if;
  v_end := coalesce(p_end, p_start);
  if v_end < p_start then raise exception 'End date is before start date'; end if;
  if p_units < l.min_units then raise exception 'Minimum booking is % units', l.min_units; end if;
  perform public.assert_available(l.id, p_start, v_end);
  total := round(l.price * p_units, 2);
  insert into public.bookings(listing_id, buyer_id, owner_id, start_date, end_date, units, unit_price, total_price, buyer_message)
  values (l.id, auth.uid(), l.owner_id, p_start, v_end, p_units, l.price, total, p_message)
  returning id into b_id;
  perform public.write_financials(b_id, total);
  return b_id;
end $$;

-- Re-check availability when the owner accepts, in case another booking was accepted first.
create or replace function public.respond_booking(p_booking_id uuid, p_accept boolean, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  select * into b from public.bookings where id = p_booking_id;
  if not found or (b.owner_id is distinct from public.my_owner_id() and not public.is_admin()) then raise exception 'Not allowed'; end if;
  if b.status <> 'requested' then raise exception 'This booking has already been answered'; end if;
  if p_accept and b.listing_id is not null and b.start_date is not null then
    perform public.assert_available(b.listing_id, b.start_date, coalesce(b.end_date, b.start_date), b.id);
  end if;
  update public.bookings set status = case when p_accept then 'accepted'::public.booking_status else 'declined'::public.booking_status end,
         owner_response = p_note, updated_at = now()
   where id = p_booking_id;
end $$;
