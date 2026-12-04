-- Removes every demo account (…@mfx-demo.test) and everything they created:
-- listings, briefs, proposals, bookings, messages. Run this before going live.
-- Deleting a user cascades through profiles → media_owners → listings → bookings etc.
delete from auth.users where email like '%@mfx-demo.test';
