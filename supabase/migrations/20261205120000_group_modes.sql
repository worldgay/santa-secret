-- Group modes.
-- reveal_mode: manual   - the organizer opens "who gave whom" on gift day (old behaviour)
--              auto     - opens by itself on gift day
--              personal - each receiver sees only their own Santa, after marking the gift received
--              off      - pairs are never revealed
-- anonymous:   members know each other only by a per-group code; even the giver does not learn
--              the receiver's name. Enforced here, not in the UI.
alter table public.groups
  add column reveal_mode text not null default 'manual' check (reveal_mode in ('manual', 'auto', 'personal', 'off')),
  add column anonymous boolean not null default false;

alter table public.members add column alias text;
update public.members set alias = upper(substr(md5(gen_random_uuid()::text), 1, 6)) where alias is null;
alter table public.members
  alter column alias set default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  alter column alias set not null;
create unique index members_group_alias on public.members (group_id, alias);

create function public.is_anonymous(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select anonymous from public.groups where id = g), false)
$$;

create function public.gives_to(g uuid, u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.assignments where group_id = g and giver_id = auth.uid() and receiver_id = u)
$$;

-- profiles are visible through shared groups, but an anonymous group does not count
create or replace function public.shares_group(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.members m1
    join public.members m2 using (group_id)
    join public.groups g on g.id = m1.group_id
    where m1.user_id = auth.uid() and m2.user_id = u and not g.anonymous)
$$;

-- anonymous groups: a member reads only their own membership row
drop policy members_select on public.members;
create policy members_select on public.members for select to authenticated
  using (public.is_member(group_id) and (user_id = auth.uid() or not public.is_anonymous(group_id)));

-- the giver no longer reads receiver_id directly (it would name the receiver in anonymous groups)
drop policy wishlist_select on public.wishlist_items;
create policy wishlist_select on public.wishlist_items for select to authenticated
  using (user_id = auth.uid() or public.gives_to(group_id, user_id));
revoke select on public.assignments from authenticated;
grant select (group_id, giver_id, bought, received) on public.assignments to authenticated;

-- modes are set by the organizer; anonymity cannot change once pairs exist
grant update (reveal_mode, anonymous) on public.groups to authenticated;
create function public.lock_anonymous() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.anonymous is distinct from old.anonymous and old.drawn_at is not null then
    raise exception 'Анонимный режим нельзя менять после жеребьёвки';
  end if;
  return new;
end $$;
create trigger groups_lock_anonymous before update on public.groups
  for each row execute function public.lock_anonymous();

drop function public.create_group(text, int, date, date);
create function public.create_group(p_name text, p_budget int, p_draw_date date, p_gift_date date,
                                    p_reveal_mode text default 'manual', p_anonymous boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare gid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_draw_date is not null and p_gift_date is not null and p_gift_date < p_draw_date then
    raise exception 'Дата вручения раньше даты жеребьёвки';
  end if;
  insert into public.groups (name, budget, draw_date, gift_date, owner_id, reveal_mode, anonymous)
  values (trim(p_name), p_budget, p_draw_date, p_gift_date, auth.uid(), coalesce(p_reveal_mode, 'manual'), coalesce(p_anonymous, false))
  returning id into gid;
  insert into public.members (group_id, user_id) values (gid, auth.uid());
  return gid;
end $$;

-- members list: in anonymous groups everyone else is only a code (the organizer's code is hidden too)
create function public.group_members(p_group uuid)
returns table (user_id uuid, name text, avatar_url text, alias text, is_me boolean, is_owner boolean)
language sql stable security definer set search_path = '' as $$
  select case when g.anonymous and m.user_id <> auth.uid() then null else m.user_id end,
         case when g.anonymous and m.user_id <> auth.uid() then null else p.name end,
         case when g.anonymous and m.user_id <> auth.uid() then null else p.avatar_url end,
         m.alias,
         m.user_id = auth.uid(),
         m.user_id = g.owner_id and (not g.anonymous or m.user_id = auth.uid())
  from public.members m
  join public.groups g on g.id = m.group_id
  join public.profiles p on p.id = m.user_id
  where m.group_id = p_group and public.is_member(p_group)
  order by m.joined_at
$$;

-- the organizer removes someone by code (works in both modes), only before the draw
create function public.remove_member(p_group uuid, p_alias text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner(p_group) or public.is_drawn(p_group) then
    raise exception 'Удалять участников может только организатор до жеребьёвки';
  end if;
  delete from public.members where group_id = p_group and alias = upper(p_alias) and user_id <> auth.uid();
  if not found then raise exception 'Участник не найден'; end if;
end $$;

-- the giver's view of their pair
create function public.my_recipient(p_group uuid)
returns table (receiver_id uuid, name text, avatar_url text, alias text, dont_gift text, bought boolean, received boolean)
language sql stable security definer set search_path = '' as $$
  select case when g.anonymous then null else a.receiver_id end,
         case when g.anonymous then null else p.name end,
         case when g.anonymous then null else p.avatar_url end,
         m.alias, m.dont_gift, a.bought, a.received
  from public.assignments a
  join public.groups g on g.id = a.group_id
  join public.members m on m.group_id = a.group_id and m.user_id = a.receiver_id
  join public.profiles p on p.id = a.receiver_id
  where a.group_id = p_group and a.giver_id = auth.uid()
$$;

-- the receiver's view: their own code, and their Santa only in "personal" mode after receiving
-- (in anonymous groups the Santa is shown by code)
drop function public.my_santa(uuid);
create function public.my_santa(p_group uuid)
returns table (has_santa boolean, received boolean, my_alias text, santa_name text, santa_avatar text)
language sql stable security definer set search_path = '' as $$
  select true, a.received, me.alias,
         case when g.reveal_mode = 'personal' and a.received then (case when g.anonymous then '#' || gm.alias else p.name end) end,
         case when g.reveal_mode = 'personal' and a.received and not g.anonymous then p.avatar_url end
  from public.assignments a
  join public.groups g on g.id = a.group_id
  join public.members me on me.group_id = a.group_id and me.user_id = a.receiver_id
  join public.members gm on gm.group_id = a.group_id and gm.user_id = a.giver_id
  join public.profiles p on p.id = a.giver_id
  where a.group_id = p_group and a.receiver_id = auth.uid()
$$;

create or replace function public.reveal_group(p_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.groups set revealed_at = now()
  where id = p_group and owner_id = auth.uid() and drawn_at is not null and revealed_at is null
    and reveal_mode = 'manual'
    and (gift_date is null or gift_date <= (now() at time zone 'Asia/Almaty')::date);
  if not found then raise exception 'Раскрыть пары можно только в день вручения или позже'; end if;
end $$;

-- anonymous groups reveal codes, never names
create or replace function public.group_reveal(p_group uuid)
returns table (giver_name text, giver_avatar text, receiver_name text, receiver_avatar text)
language sql stable security definer set search_path = '' as $$
  select case when g.anonymous then '#' || mg.alias else pg.name end,
         case when g.anonymous then null else pg.avatar_url end,
         case when g.anonymous then '#' || mr.alias else pr.name end,
         case when g.anonymous then null else pr.avatar_url end
  from public.assignments a
  join public.groups g on g.id = a.group_id
  join public.profiles pg on pg.id = a.giver_id
  join public.profiles pr on pr.id = a.receiver_id
  join public.members mg on mg.group_id = a.group_id and mg.user_id = a.giver_id
  join public.members mr on mr.group_id = a.group_id and mr.user_id = a.receiver_id
  where a.group_id = p_group and public.is_member(p_group)
    and ((g.reveal_mode = 'manual' and g.revealed_at is not null)
      or (g.reveal_mode = 'auto' and g.drawn_at is not null
          and (g.gift_date is null or g.gift_date <= (now() at time zone 'Asia/Almaty')::date)))
  order by 1
$$;

revoke execute on function public.is_anonymous(uuid), public.gives_to(uuid, uuid), public.lock_anonymous(),
  public.create_group(text, int, date, date, text, boolean), public.group_members(uuid),
  public.remove_member(uuid, text), public.my_recipient(uuid), public.my_santa(uuid) from public, anon;
grant execute on function public.is_anonymous(uuid), public.gives_to(uuid, uuid),
  public.create_group(text, int, date, date, text, boolean), public.group_members(uuid),
  public.remove_member(uuid, text), public.my_recipient(uuid), public.my_santa(uuid) to authenticated;
