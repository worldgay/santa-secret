-- Optional reveal on gift day: the organizer opens "who gave whom" for the group.
alter table public.groups add column revealed_at timestamptz;

create function public.reveal_group(p_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.groups set revealed_at = now()
  where id = p_group and owner_id = auth.uid() and drawn_at is not null and revealed_at is null
    and (gift_date is null or gift_date <= (now() at time zone 'Asia/Almaty')::date);
  if not found then raise exception 'Раскрыть пары можно только в день вручения или позже'; end if;
end $$;

-- pairs are returned only after the reveal, and only to members
create function public.group_reveal(p_group uuid)
returns table (giver_name text, giver_avatar text, receiver_name text, receiver_avatar text)
language sql stable security definer set search_path = '' as $$
  select pg.name, pg.avatar_url, pr.name, pr.avatar_url
  from public.assignments a
  join public.groups g on g.id = a.group_id
  join public.profiles pg on pg.id = a.giver_id
  join public.profiles pr on pr.id = a.receiver_id
  where a.group_id = p_group and g.revealed_at is not null and public.is_member(p_group)
  order by pg.name
$$;

revoke execute on function public.reveal_group(uuid), public.group_reveal(uuid) from anon, public;
grant execute on function public.reveal_group(uuid), public.group_reveal(uuid) to authenticated;
