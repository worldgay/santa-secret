-- A participant may name up to two members they would rather not draw (an ex, a boss). Private to
-- that participant; the draw treats it like an organizer exclusion. Only before the draw and only in
-- groups with names (in an anonymous group nobody knows who is who).
create table public.personal_exclusions (
  group_id uuid not null,
  user_id uuid not null,
  other_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id, other_id),
  check (user_id <> other_id),
  foreign key (group_id, user_id) references public.members on delete cascade,
  foreign key (group_id, other_id) references public.members on delete cascade
);
alter table public.personal_exclusions enable row level security;
revoke all on public.personal_exclusions from anon, authenticated;
grant select, delete on public.personal_exclusions to authenticated;

create policy personal_exclusions_select on public.personal_exclusions for select to authenticated
  using (user_id = auth.uid());
create policy personal_exclusions_delete on public.personal_exclusions for delete to authenticated
  using (user_id = auth.uid() and not public.is_drawn(group_id));

create function public.add_personal_exclusion(p_group uuid, p_other uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_member(p_group) or not exists (select 1 from public.members where group_id = p_group and user_id = p_other) then
    raise exception 'Участник не найден';
  end if;
  if public.is_drawn(p_group) then raise exception 'Жеребьёвка в этой группе уже прошла'; end if;
  if public.is_anonymous(p_group) then raise exception 'В анонимной группе исключения недоступны'; end if;
  if p_other = auth.uid() then raise exception 'Участник не найден'; end if;
  if (select count(*) from public.personal_exclusions where group_id = p_group and user_id = auth.uid()) >= 2 then
    raise exception 'Можно исключить не больше двух человек';
  end if;
  insert into public.personal_exclusions (group_id, user_id, other_id) values (p_group, auth.uid(), p_other)
  on conflict do nothing;
end $$;
revoke execute on function public.add_personal_exclusion(uuid, uuid) from public, anon;
grant execute on function public.add_personal_exclusion(uuid, uuid) to authenticated;

-- the server reads them for the draw
grant select on public.personal_exclusions to anon;
create policy svc_personal_exclusions on public.personal_exclusions for select to anon using (public.is_service());
