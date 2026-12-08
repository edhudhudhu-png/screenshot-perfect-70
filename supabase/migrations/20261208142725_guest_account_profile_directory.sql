-- Expose account profiles to authorized guest administrators and keep email synced from Auth.
alter table public.profiles
  add column if not exists email text not null default '';

update public.profiles as profile
set email = coalesce(auth_user.email, '')
from auth.users as auth_user
where auth_user.id = profile.id
  and profile.email is distinct from coalesce(auth_user.email, '');

create or replace function private.sync_auth_email_to_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.profiles (id, email)
  values (new.id, coalesce(new.email, ''))
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$function$;

revoke all on function private.sync_auth_email_to_profile() from public, anon, authenticated;

drop trigger if exists auth_user_email_profile_sync on auth.users;
create trigger auth_user_email_profile_sync
  after insert or update of email on auth.users
  for each row execute function private.sync_auth_email_to_profile();

drop policy if exists profiles_read_guest_admin on public.profiles;
create policy profiles_read_guest_admin
  on public.profiles
  for select
  to authenticated
  using (
    private.has_network_permission('guests.pii.read')
    or private.has_network_permission('guests.pii.manage')
  );

drop policy if exists network_staff_read_guest_admin on public.network_staff;
create policy network_staff_read_guest_admin
  on public.network_staff
  for select
  to authenticated
  using (private.has_network_permission('guests.read'));
