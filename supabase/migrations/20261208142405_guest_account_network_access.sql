-- Integrate self-service guest accounts with the existing customer and permission schema.
-- Profiles are created by private.handle_auth_user_profile() on auth.users signup.
-- Guest contact data remains in guest_private_details and is protected separately from profile data.

drop policy if exists guests_read_network_staff on public.guests;
create policy guests_read_network_staff
  on public.guests
  for select
  to authenticated
  using (private.has_network_permission('guests.read'));

drop policy if exists guest_private_details_read_network_staff on public.guest_private_details;
create policy guest_private_details_read_network_staff
  on public.guest_private_details
  for select
  to authenticated
  using (
    private.has_network_permission('guests.pii.read')
    or private.has_network_permission('guests.pii.manage')
  );
