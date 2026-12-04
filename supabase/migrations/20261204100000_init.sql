-- SantaSecret schema. Every table has RLS. Pairs (assignments) are readable
-- only by the giver; there is deliberately no organizer policy.

-- ───────────── tables ─────────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  avatar_url text check (char_length(avatar_url) <= 500),
  created_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  budget integer check (budget between 0 and 100000000),
  draw_date date,
  gift_date date,
  invite_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  owner_id uuid not null references public.profiles on delete cascade,
  drawn_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  dont_gift text not null default '' check (char_length(dont_gift) <= 500),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index on public.members (user_id);

create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  user_id uuid not null,
  title text not null check (char_length(title) between 1 and 200),
  comment text not null default '' check (char_length(comment) <= 1000),
  url text check (url ~* '^https?://' and char_length(url) <= 1000),
  created_at timestamptz not null default now(),
  foreign key (group_id, user_id) references public.members on delete cascade
);
create index on public.wishlist_items (group_id, user_id);

create table public.exclusions (
  group_id uuid not null,
  a uuid not null,
  b uuid not null,
  primary key (group_id, a, b),
  check (a < b),
  foreign key (group_id, a) references public.members on delete cascade,
  foreign key (group_id, b) references public.members on delete cascade
);

create table public.assignments (
  group_id uuid not null,
  giver_id uuid not null,
  receiver_id uuid not null,
  bought boolean not null default false,
  received boolean not null default false,
  primary key (group_id, giver_id),
  unique (group_id, receiver_id),
  check (giver_id <> receiver_id),
  foreign key (group_id, giver_id) references public.members on delete cascade,
  foreign key (group_id, receiver_id) references public.members on delete cascade
);

-- One thread per pair, keyed by the giver. The sender is stored as a flag,
-- so a receiver-facing view never needs (or exposes) the giver's id.
create table public.messages (
  id bigint generated always as identity primary key,
  group_id uuid not null,
  giver_id uuid not null,
  from_giver boolean not null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  foreign key (group_id, giver_id) references public.assignments on delete cascade
);
create index on public.messages (group_id, giver_id, id);

create table public.tg_links (
  user_id uuid primary key references public.profiles on delete cascade,
  chat_id bigint not null
);

-- ───────────── helpers (definer: avoid RLS recursion) ─────────────
create function public.is_member(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where group_id = g and user_id = auth.uid())
$$;

create function public.is_owner(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.groups where id = g and owner_id = auth.uid())
$$;

create function public.is_drawn(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.groups where id = g and drawn_at is not null)
$$;

create function public.shares_group(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.members m1 join public.members m2 using (group_id)
    where m1.user_id = auth.uid() and m2.user_id = u)
$$;

-- ───────────── RLS ─────────────
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.members enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.exclusions enable row level security;
alter table public.assignments enable row level security;
alter table public.messages enable row level security;
alter table public.tg_links enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_group(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy groups_select on public.groups for select to authenticated
  using (public.is_member(id));
create policy groups_update on public.groups for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy groups_delete on public.groups for delete to authenticated
  using (owner_id = auth.uid());

create policy members_select on public.members for select to authenticated
  using (public.is_member(group_id));
create policy members_update on public.members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
-- leave (not organizer) or organizer removes someone else; only before the draw
create policy members_delete on public.members for delete to authenticated
  using (not public.is_drawn(group_id) and (
    (user_id = auth.uid() and not public.is_owner(group_id))
    or (user_id <> auth.uid() and public.is_owner(group_id))));

create policy wishlist_select on public.wishlist_items for select to authenticated
  using (user_id = auth.uid() or exists (
    select 1 from public.assignments a
    where a.group_id = wishlist_items.group_id and a.giver_id = auth.uid()
      and a.receiver_id = wishlist_items.user_id));
create policy wishlist_insert on public.wishlist_items for insert to authenticated
  with check (user_id = auth.uid() and public.is_member(group_id));
create policy wishlist_update on public.wishlist_items for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_member(group_id));
create policy wishlist_delete on public.wishlist_items for delete to authenticated
  using (user_id = auth.uid());

create policy exclusions_select on public.exclusions for select to authenticated
  using (public.is_owner(group_id));
create policy exclusions_insert on public.exclusions for insert to authenticated
  with check (public.is_owner(group_id) and not public.is_drawn(group_id));
create policy exclusions_delete on public.exclusions for delete to authenticated
  using (public.is_owner(group_id) and not public.is_drawn(group_id));

-- the core anonymity rule: only the giver sees a pair
create policy assignments_select on public.assignments for select to authenticated
  using (giver_id = auth.uid());

create policy messages_select on public.messages for select to authenticated
  using (giver_id = auth.uid());

create policy tg_links_select on public.tg_links for select to authenticated
  using (user_id = auth.uid());

-- column-level write limits (RLS is row-level only)
revoke insert, update on public.profiles, public.groups, public.members from anon, authenticated;
grant update (name, avatar_url) on public.profiles to authenticated;
grant update (name, budget, draw_date, gift_date) on public.groups to authenticated;
grant update (dont_gift) on public.members to authenticated;
revoke insert, update, delete on public.assignments, public.messages, public.tg_links from anon, authenticated;
revoke all on public.wishlist_items, public.exclusions from anon;

-- ───────────── profile on signup ─────────────
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)), 60));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────── RPCs ─────────────
create function public.create_group(p_name text, p_budget int, p_draw_date date, p_gift_date date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare gid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_draw_date is not null and p_gift_date is not null and p_gift_date < p_draw_date then
    raise exception 'Дата вручения раньше даты жеребьёвки';
  end if;
  insert into public.groups (name, budget, draw_date, gift_date, owner_id)
  values (trim(p_name), p_budget, p_draw_date, p_gift_date, auth.uid()) returning id into gid;
  insert into public.members (group_id, user_id) values (gid, auth.uid());
  return gid;
end $$;

create function public.group_preview(p_code text)
returns table (id uuid, name text, budget int, draw_date date, gift_date date, drawn boolean,
               member_count int, owner_name text, already_member boolean)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name, g.budget, g.draw_date, g.gift_date, g.drawn_at is not null,
         (select count(*)::int from public.members m where m.group_id = g.id),
         (select p.name from public.profiles p where p.id = g.owner_id),
         exists (select 1 from public.members m where m.group_id = g.id and m.user_id = auth.uid())
  from public.groups g
  where g.invite_code = upper(trim(p_code)) and auth.uid() is not null
$$;

create function public.join_group(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into g from public.groups where invite_code = upper(trim(p_code));
  if not found then raise exception 'Группа с таким кодом не найдена'; end if;
  if exists (select 1 from public.members where group_id = g.id and user_id = auth.uid()) then
    return g.id;
  end if;
  if g.drawn_at is not null then raise exception 'Жеребьёвка в этой группе уже прошла'; end if;
  insert into public.members (group_id, user_id) values (g.id, auth.uid());
  return g.id;
end $$;

create function public.set_bought(p_group uuid, p_value boolean) returns void
language sql security definer set search_path = '' as $$
  update public.assignments set bought = p_value where group_id = p_group and giver_id = auth.uid()
$$;

create function public.set_received(p_group uuid, p_value boolean) returns void
language sql security definer set search_path = '' as $$
  update public.assignments set received = p_value where group_id = p_group and receiver_id = auth.uid()
$$;

-- what the receiver may know about their own santa: only whether one exists and "received"
create function public.my_santa(p_group uuid) returns table (has_santa boolean, received boolean)
language sql stable security definer set search_path = '' as $$
  select true, a.received from public.assignments a
  where a.group_id = p_group and a.receiver_id = auth.uid()
$$;

-- counts only, never names
create function public.group_progress(p_group uuid) returns table (total int, bought int, received int)
language sql stable security definer set search_path = '' as $$
  select count(*)::int, count(*) filter (where a.bought)::int, count(*) filter (where a.received)::int
  from public.assignments a
  where a.group_id = p_group
  having public.is_member(p_group)
$$;

-- receiver's side of the chat: no giver id is returned
create function public.santa_messages(p_group uuid)
returns table (id bigint, body text, created_at timestamptz, mine boolean)
language sql stable security definer set search_path = '' as $$
  select m.id, m.body, m.created_at, not m.from_giver
  from public.messages m
  join public.assignments a on a.group_id = m.group_id and a.giver_id = m.giver_id
  where a.group_id = p_group and a.receiver_id = auth.uid()
  order by m.id
$$;

create function public.send_message(p_group uuid, p_to_santa boolean, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_giver uuid;
begin
  if p_to_santa then
    select giver_id into v_giver from public.assignments where group_id = p_group and receiver_id = auth.uid();
  else
    select giver_id into v_giver from public.assignments where group_id = p_group and giver_id = auth.uid();
  end if;
  if v_giver is null then raise exception 'Чат доступен после жеребьёвки'; end if;
  insert into public.messages (group_id, giver_id, from_giver, body)
  values (p_group, v_giver, not p_to_santa, trim(p_body));
end $$;

revoke execute on all functions in schema public from anon, public;
grant execute on all functions in schema public to authenticated;

-- ───────────── storage: avatars ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_select on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
