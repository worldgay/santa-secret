import "server-only";
import { draw } from "@/lib/draw";
import { dict, type Dict } from "@/lib/i18n";
import { createAdminClient } from "@/lib/supabase/server";
import { notify } from "@/lib/telegram";
import { esc, siteUrl, today } from "@/lib/utils";

/**
 * Runs the draw for a group with the service role. Callers must check rights
 * (organizer, or draw date reached) before calling. Idempotent: a drawn group
 * is left untouched.
 */
export async function runDraw(groupId: string, t: Dict = dict("ru")): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { data: g } = await admin.from("groups").select("id, name, drawn_at, anonymous, self_exclusions").eq("id", groupId).single();
  if (!g) return { error: t.draw.notFound };
  if (g.drawn_at) return {};

  const [{ data: members }, { data: ex }, { data: mine }] = await Promise.all([
    admin.from("members").select("user_id, alias, profiles(name)").eq("group_id", groupId),
    admin.from("exclusions").select("a, b").eq("group_id", groupId),
    admin.from("personal_exclusions").select("user_id, other_id").eq("group_id", groupId),
  ]);
  const ids = (members ?? []).map((m) => m.user_id as string);
  if (ids.length < 3) return { error: t.draw.needThree };

  const res = draw(ids, [
    ...(ex ?? []).map((e) => [e.a, e.b] as const),
    ...(g.self_exclusions ? mine ?? [] : []).map((e) => [e.user_id, e.other_id] as const), // a participant's own "rather not"
  ]);
  if (!res.ok) {
    const m = members!.find((x) => x.user_id === res.stuck);
    const who = g.anonymous ? (m && t.group.member(m.alias)) : (m?.profiles as { name?: string } | null)?.name;
    return { error: t.draw.impossible(who ?? t.draw.member) };
  }

  // claim the group first so two concurrent draws cannot both write
  const { data: claimed } = await admin
    .from("groups")
    .update({ drawn_at: new Date().toISOString() })
    .eq("id", groupId)
    .is("drawn_at", null)
    .select("id");
  if (!claimed?.length) return {};

  const rows = Object.entries(res.pairs).map(([giver_id, receiver_id]) => ({ group_id: groupId, giver_id, receiver_id }));
  const { error } = await admin.from("assignments").insert(rows);
  if (error) {
    await admin.from("groups").update({ drawn_at: null }).eq("id", groupId);
    return { error: t.draw.saveFailed };
  }

  await notify(
    ids,
    `🎅 Жеребьёвка в группе «${esc(g.name)}» прошла!\nУзнайте, кому вы дарите подарок: ${siteUrl()}/g/${groupId}`,
  );
  return {};
}

/**
 * Draws every group whose draw date has come. Used by the daily cron (warnOwner: tells the owner once
 * if the draw is impossible), the frequent auto-draw ping and page visits.
 */
export async function runDueDraws(groupId?: string, warnOwner = false) {
  const admin = createAdminClient();
  let q = admin.from("groups").select("id, owner_id, name, draw_date").is("drawn_at", null).lte("draw_date", today());
  if (groupId) q = q.eq("id", groupId);
  const { data } = await q;
  for (const g of data ?? []) {
    const { error } = await runDraw(g.id);
    // Retried daily until it succeeds, but the owner hears about a failure once: on the draw date itself.
    if (error && warnOwner && g.draw_date === today()) await notify([g.owner_id], `⚠️ Автожеребьёвка в группе «${esc(g.name)}» не прошла: ${esc(error)}`);
  }
}
