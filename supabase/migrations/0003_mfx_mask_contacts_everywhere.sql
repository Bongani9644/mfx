-- Hide phone numbers and email addresses everywhere buyers and owners write to each other,
-- so deals stay on MFX.
create or replace function public.mask_contacts(t text) returns text
language sql immutable set search_path = public as $$
  select case when t is null then null else
    regexp_replace(
      regexp_replace(t, '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[contact hidden]', 'g'),
      '(\+?\d[\d\s().-]{7,}\d)', '[contact hidden]', 'g')
  end;
$$;

create or replace function public.mask_contact_fields() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_table_name = 'bookings' then
    new.buyer_message := public.mask_contacts(new.buyer_message);
    new.owner_response := public.mask_contacts(new.owner_response);
  elsif tg_table_name = 'proposals' then
    new.message := public.mask_contacts(new.message);
  elsif tg_table_name = 'campaign_briefs' then
    new.description := public.mask_contacts(new.description);
    new.objective := public.mask_contacts(new.objective);
  elsif tg_table_name = 'messages' then
    new.body := public.mask_contacts(new.body);
  end if;
  return new;
end $$;

drop trigger if exists mask_messages on public.messages;
drop function if exists public.mask_contact_details();
create trigger mask_contacts before insert or update on public.messages for each row execute function public.mask_contact_fields();
create trigger mask_contacts before insert or update on public.bookings for each row execute function public.mask_contact_fields();
create trigger mask_contacts before insert or update on public.proposals for each row execute function public.mask_contact_fields();
create trigger mask_contacts before insert or update on public.campaign_briefs for each row execute function public.mask_contact_fields();
revoke execute on function public.mask_contact_fields() from public, anon, authenticated;
