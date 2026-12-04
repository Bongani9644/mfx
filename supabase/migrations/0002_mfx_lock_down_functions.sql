-- Commission rate must never be readable by buyers or the public.
revoke execute on function public.commission_rate() from public, anon, authenticated;
-- Trigger functions are never called directly.
revoke execute on function public.guard_listing_write() from public, anon, authenticated;
revoke execute on function public.guard_owner_update() from public, anon, authenticated;
revoke execute on function public.guard_profile_update() from public, anon, authenticated;
revoke execute on function public.mask_contact_details() from public, anon, authenticated;
-- Helpers only needed by signed-in users' policies.
revoke execute on function public.can_access_thread(uuid, uuid) from public, anon;
revoke execute on function public.i_own_brief(uuid) from public, anon;
revoke execute on function public.i_proposed_on(uuid) from public, anon;
revoke execute on function public.i_am_verified_owner() from public, anon;
grant execute on function public.can_access_thread(uuid, uuid) to authenticated;
grant execute on function public.i_own_brief(uuid) to authenticated;
grant execute on function public.i_proposed_on(uuid) to authenticated;
grant execute on function public.i_am_verified_owner() to authenticated;
