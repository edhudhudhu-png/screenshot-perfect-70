-- Guest accounts: profile records and role-based administration.
-- After the first administrator signs up, grant access manually with:
-- insert into public.user_roles (user_id, role)
-- select id, 'admin' from auth.users where email = 'ADMIN_EMAIL';
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin')),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create or replace function public.has_admin_role(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = 'admin'
  );
$$;

create or replace function public.handle_new_guest()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_guest on auth.users;
create trigger on_auth_user_created_guest
  after insert on auth.users
  for each row execute procedure public.handle_new_guest();

create or replace function public.sync_guest_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute procedure public.sync_guest_email();

create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_profile_updated_at();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

-- Guests may edit only their name and phone; email follows the authenticated account.
revoke update on public.profiles from authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

drop policy if exists "Guests read own profile or admins read all" on public.profiles;
create policy "Guests read own profile or admins read all"
  on public.profiles for select to authenticated
  using (auth.uid() = id or public.has_admin_role(auth.uid()));

drop policy if exists "Guests update own profile" on public.profiles;
create policy "Guests update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Admins read roles" on public.user_roles;
create policy "Admins read roles"
  on public.user_roles for select to authenticated
  using (public.has_admin_role(auth.uid()));

-- No client-side INSERT/UPDATE/DELETE policy is intentionally provided for user_roles.
-- Role assignment must be performed by a trusted administrator through SQL/service role.
