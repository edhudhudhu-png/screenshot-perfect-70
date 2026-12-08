-- Make Auth email synchronization safe regardless of Auth trigger execution order.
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
