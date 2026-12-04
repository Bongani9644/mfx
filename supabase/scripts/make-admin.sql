-- Give an existing MFX account admin rights.
-- 1. Sign up on the site normally with the email below.
-- 2. Run this in Supabase → SQL Editor.
update public.profiles
   set role = 'admin'
 where id = (select id from auth.users where email = 'bongani@purplewire.co.za');
