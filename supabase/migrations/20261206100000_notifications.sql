-- In-app notifications (the bell): written only by the server (x-app-secret), each user reads and
-- marks read only their own. Realtime delivers new rows to the owner; RLS applies to Realtime too.
create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  body text not null check (char_length(body) <= 1000),
  url text check (char_length(url) <= 500),
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, id desc);
alter table public.notifications enable row level security;

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant insert on public.notifications to anon;
create policy svc_notifications on public.notifications for insert to anon with check (public.is_service());

alter publication supabase_realtime add table public.notifications;
