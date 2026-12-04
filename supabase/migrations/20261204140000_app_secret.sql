-- Server-side privileged access without the service_role key.
-- The server sends its own random secret in the x-app-secret header; the DB keeps
-- only its sha256. Matching requests (role anon) get exactly the rights below.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.app_secret (hash text primary key);
alter table private.app_secret enable row level security; -- no policies: read only via is_service()

create function public.is_service() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.app_secret
    where hash = encode(sha256(convert_to(
      coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-app-secret', ''), 'utf8')), 'hex')
  );
$$;
revoke execute on function public.is_service() from public;
grant execute on function public.is_service() to anon;

-- what the server needs: draw, auto-draw, reminders, Telegram links
create policy svc_profiles on public.profiles for select to anon using (public.is_service());
create policy svc_groups on public.groups for all to anon using (public.is_service()) with check (public.is_service());
create policy svc_members on public.members for select to anon using (public.is_service());
create policy svc_exclusions on public.exclusions for select to anon using (public.is_service());
create policy svc_assignments on public.assignments for all to anon using (public.is_service()) with check (public.is_service());
create policy svc_tg_links on public.tg_links for all to anon using (public.is_service()) with check (public.is_service());
grant update (drawn_at) on public.groups to anon;
grant select on public.exclusions to anon;
grant insert on public.assignments to anon;
grant insert, update, delete on public.tg_links to anon;

-- account deletion by the user themself (cascades to all their data)
create function public.delete_me() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
