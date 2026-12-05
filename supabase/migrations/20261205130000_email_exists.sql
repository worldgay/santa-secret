-- Login and password reset tell the user when no account has this email.
-- Server only (x-app-secret or service_role); anyone else gets false, signed-in users cannot call it.
create or replace function public.svc_email_exists(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select (public.is_service() or auth.role() = 'service_role') and exists (select 1 from auth.users where lower(email) = lower(trim(p_email)));
$$;
revoke execute on function public.svc_email_exists(text) from public, authenticated;
grant execute on function public.svc_email_exists(text) to anon;
