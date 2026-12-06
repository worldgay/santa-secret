-- A member leaving a drawn group (account deletion) must not leave their Santa without a recipient:
-- the chain giver -> leaver -> receiver is stitched into giver -> receiver. The giver's old chat
-- thread was with the leaver, so it is cleared; the new receiver must not read it.
create function public.stitch_pairs() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_giver uuid;
  v_receiver uuid;
  v_name text;
begin
  select name into v_name from public.groups where id = old.group_id;
  if not found then return old; end if; -- the whole group is being deleted

  select giver_id into v_giver from public.assignments where group_id = old.group_id and receiver_id = old.user_id;
  if v_giver is null then return old; end if; -- not drawn yet
  select receiver_id into v_receiver from public.assignments where group_id = old.group_id and giver_id = old.user_id;

  delete from public.assignments where group_id = old.group_id and giver_id = old.user_id; -- frees v_receiver
  delete from public.messages where group_id = old.group_id and giver_id = v_giver;

  if v_receiver is null or v_receiver = v_giver then
    -- a pair of two: the giver would give to themselves, so they simply have no recipient now
    delete from public.assignments where group_id = old.group_id and giver_id = v_giver;
    insert into public.notifications (user_id, body, url)
    values (v_giver, '🔁 Ваш получатель в группе «' || v_name || '» удалил аккаунт. Дарить больше некому.', '/g/' || old.group_id);
  else
    update public.assignments set receiver_id = v_receiver, bought = false, received = false
    where group_id = old.group_id and giver_id = v_giver;
    insert into public.notifications (user_id, body, url)
    values (v_giver, '🔁 Ваш получатель в группе «' || v_name || '» удалил аккаунт. У вас новый получатель', '/g/' || old.group_id || '/recipient');
  end if;
  return old;
end $$;
revoke execute on function public.stitch_pairs() from public, anon, authenticated;

create trigger members_stitch before delete on public.members
  for each row execute function public.stitch_pairs();
