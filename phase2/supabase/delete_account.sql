-- ============================================================
-- Delete-account support  (v2 — re-run me, replaces the old one)
-- Run this in: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================
--
-- Lets a signed-in user permanently delete their OWN account.
-- It can only ever delete the caller (auth.uid()) — there is no
-- way to pass someone else's id.
--
-- NOTE: photos are removed by the website through the Storage API
-- *before* it calls this function — Supabase no longer allows SQL
-- functions to delete rows from storage.objects directly (that is
-- what caused the 403 in v1 of this script).
--
-- Deleting the auth.users row cascades to:
--   - profiles      (references auth.users on delete cascade)
--   - tryon_jobs    (references profiles on delete cascade)

create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;

  delete from auth.users where id = auth.uid();
end;
$$;

-- Only signed-in users may call it
revoke execute on function public.delete_account() from anon, public;
grant execute on function public.delete_account() to authenticated;
