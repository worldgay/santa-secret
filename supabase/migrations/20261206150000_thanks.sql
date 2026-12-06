-- Thank-you from the receiver to their Santa: a short note and a photo of the gift.
-- Stored on the pair row. The giver reads it on their own row (RLS: giver_id = auth.uid()); the rest
-- of the group sees it only in the reveal, through group_reveal().
alter table public.assignments
  add column thanks text check (char_length(thanks) <= 300),
  add column thanks_photo text;
grant select (thanks, thanks_photo) on public.assignments to authenticated;

-- private bucket; files live under the receiver's own folder
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('thanks', 'thanks', false, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- who may open a thank-you photo: its receiver, its giver, or the group once pairs are revealed
create function public.thanks_visible(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.assignments a join public.groups g on g.id = a.group_id
    where a.thanks_photo = p_name
      and (a.giver_id = auth.uid() or a.receiver_id = auth.uid()
        or (public.is_member(a.group_id)
          and ((g.reveal_mode = 'manual' and g.revealed_at is not null)
            or (g.reveal_mode = 'auto' and g.drawn_at is not null
                and (g.gift_date is null or g.gift_date <= (now() at time zone 'Asia/Almaty')::date))))))
$$;
revoke execute on function public.thanks_visible(text) from public, anon;
grant execute on function public.thanks_visible(text) to authenticated;

create policy thanks_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'thanks' and (storage.foldername(name))[1] = auth.uid()::text);
create policy thanks_delete on storage.objects for delete to authenticated
  using (bucket_id = 'thanks' and (storage.foldername(name))[1] = auth.uid()::text);
create policy thanks_select on storage.objects for select to authenticated
  using (bucket_id = 'thanks' and ((storage.foldername(name))[1] = auth.uid()::text or public.thanks_visible(name)));

-- the receiver says thanks (this also marks the gift received); the photo must be their own upload
create function public.send_thanks(p_group uuid, p_text text, p_photo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_photo is not null and split_part(p_photo, '/', 1) <> auth.uid()::text then
    raise exception 'Фото не найдено';
  end if;
  update public.assignments
  set thanks = nullif(btrim(p_text), ''), thanks_photo = coalesce(p_photo, thanks_photo), received = true
  where group_id = p_group and receiver_id = auth.uid();
  if not found then raise exception 'Пара не найдена'; end if;
end $$;
revoke execute on function public.send_thanks(uuid, text, text) from public, anon;
grant execute on function public.send_thanks(uuid, text, text) to authenticated;

-- my_santa: the receiver sees what they already sent
drop function public.my_santa(uuid);
create function public.my_santa(p_group uuid)
returns table (has_santa boolean, received boolean, my_alias text, santa_name text, santa_avatar text, thanks text, thanks_photo text)
language sql stable security definer set search_path = '' as $$
  select true, a.received, me.alias,
         case when g.reveal_mode = 'personal' and a.received then (case when g.anonymous then '#' || gm.alias else p.name end) end,
         case when g.reveal_mode = 'personal' and a.received and not g.anonymous then p.avatar_url end,
         a.thanks, a.thanks_photo
  from public.assignments a
  join public.groups g on g.id = a.group_id
  join public.members me on me.group_id = a.group_id and me.user_id = a.receiver_id
  join public.members gm on gm.group_id = a.group_id and gm.user_id = a.giver_id
  join public.profiles p on p.id = a.giver_id
  where a.group_id = p_group and a.receiver_id = auth.uid()
$$;
revoke execute on function public.my_santa(uuid) from public, anon;
grant execute on function public.my_santa(uuid) to authenticated;

-- the reveal carries the thank-you too
drop function public.group_reveal(uuid);
create function public.group_reveal(p_group uuid)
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
      or (g.reveal_mode = 'auto' and g.drawn_at is not null
          and (g.gift_date is null or g.gift_date <= (now() at time zone 'Asia/Almaty')::date)))
  order by 1
$$;
revoke execute on function public.group_reveal(uuid) from public, anon;
grant execute on function public.group_reveal(uuid) to authenticated;
