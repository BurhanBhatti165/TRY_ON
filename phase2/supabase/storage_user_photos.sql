-- ============================================================
-- Digital Clone photo storage — PRIVATE bucket + access rules
-- Run this in: Supabase Dashboard -> SQL Editor -> New query
-- ============================================================

-- Private bucket: nobody can read these photos without being signed in
-- as their owner. Photos live at  user-photos/<user_id>/<slot>.jpg
insert into storage.buckets (id, name, public)
values ('user-photos', 'user-photos', false)
on conflict (id) do nothing;

-- Each user can only touch files inside their own <user_id>/ folder
drop policy if exists "users read own photos" on storage.objects;
create policy "users read own photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'user-photos'
         and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "users upload own photos" on storage.objects;
create policy "users upload own photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'user-photos'
              and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "users replace own photos" on storage.objects;
create policy "users replace own photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'user-photos'
         and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "users delete own photos" on storage.objects;
create policy "users delete own photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'user-photos'
         and (storage.foldername(name))[1] = auth.uid()::text);

-- Safety net: let users create their own profile row if the signup
-- trigger ever missed them (e.g. accounts created while it was broken)
drop policy if exists "users insert own profile" on profiles;
create policy "users insert own profile" on profiles
  for insert to authenticated
  with check (auth.uid() = id);
