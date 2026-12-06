-- Gift day comes on the date, or earlier once every gift in the group is marked received.
-- One rule for the reveal, the reveal button and the thank-you photos.
create function public.gift_day(p_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select g.drawn_at is not null
     and (g.gift_date is null or g.gift_date <= (now() at time zone 'Asia/Almaty')::date
          or not exists (select 1 from public.assignments a where a.group_id = g.id and not a.received))
  from public.groups g where g.id = p_group
$$;
revoke execute on function public.gift_day(uuid) from public, anon;
grant execute on function public.gift_day(uuid) to authenticated;

create or replace function public.reveal_group(p_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.groups set revealed_at = now()
  where id = p_group and owner_id = auth.uid() and revealed_at is null
    and reveal_mode = 'manual' and public.gift_day(p_group);
  if not found then raise exception 'Раскрыть пары можно только в день вручения или когда все получили подарки'; end if;
end $$;

create or replace function public.group_reveal(p_group uuid)
returns table (giver_name text, giver_avatar text, receiver_name text, receiver_avatar text, thanks text, thanks_photo text)
language sql stable security definer set search_path = '' as $$
  select case when g.anonymous then '#' || mg.alias else pg.name end,
         case when g.anonymous then null else pg.avatar_url end,
         case when g.anonymous then '#' || mr.alias else pr.name end,
         case when g.anonymous then null else pr.avatar_url end,
         a.thanks, a.thanks_photo
  from public.assignments a
  join public.groups g on g.id = a.group_id
  join public.profiles pg on pg.id = a.giver_id
  join public.profiles pr on pr.id = a.receiver_id
  join public.members mg on mg.group_id = a.group_id and mg.user_id = a.giver_id
  join public.members mr on mr.group_id = a.group_id and mr.user_id = a.receiver_id
  where a.group_id = p_group and public.is_member(p_group)
    and ((g.reveal_mode = 'manual' and g.revealed_at is not null)
      or (g.reveal_mode = 'auto' and public.gift_day(p_group)))
  order by 1
$$;

create or replace function public.thanks_visible(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.assignments a join public.groups g on g.id = a.group_id
    where a.thanks_photo = p_name
      and (a.giver_id = auth.uid() or a.receiver_id = auth.uid()
        or (public.is_member(a.group_id)
          and ((g.reveal_mode = 'manual' and g.revealed_at is not null)
            or (g.reveal_mode = 'auto' and public.gift_day(a.group_id))))))
$$;
