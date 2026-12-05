-- Email notifications: the server (x-app-secret) may read the addresses of the users it notifies.
-- Anyone else gets an empty result; signed-in users cannot call it at all.
create function public.svc_user_emails(p_ids uuid[]) returns table (id uuid, email text)
language sql stable security definer set search_path = '' as $$
  select u.id, u.email::text from auth.users u
  where public.is_service() and u.id = any(p_ids) and u.email is not null;
$$;
revoke execute on function public.svc_user_emails(uuid[]) from public, authenticated;
grant execute on function public.svc_user_emails(uuid[]) to anon;
