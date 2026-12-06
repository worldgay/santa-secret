import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { createClient as createSupabase } from "@supabase/supabase-js";
import type { Dict } from "@/lib/i18n";
import { runDraw } from "@/lib/run-draw";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { notify } from "@/lib/telegram";
import { DEMO_DOMAIN, esc, siteUrl, today } from "@/lib/utils";

const account = () => ({ email: `${randomUUID()}@${DEMO_DOMAIN}`, password: randomBytes(18).toString("base64url") });

/** A signed-up user with their own in-memory session, like a separate browser. */
async function bot(name: string) {
  const c = createSupabase(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await c.auth.signUp({ ...account(), options: { data: { name } } });
  if (error || !data.user || !data.session) throw error ?? new Error("no session");
  return { id: data.user.id, c };
}

/**
 * "Try it in a minute": signs the visitor in as a fresh guest account and builds a group with four
 * bot members through the normal RLS paths (sign-up, join by code, own wishlist), then runs the real
 * server draw, has the bots thank their Santas and the visitor's Santa say hello. Returns the group id.
 * ponytail: demo accounts are never cleaned up; add a cron sweep of @DEMO_DOMAIN users if they pile up.
 */
export async function createDemo(t: Dict): Promise<string> {
  const d = t.demo;
  const supabase = await createClient(); // cookie session: the visitor stays signed in
  const { data: me, error } = await supabase.auth.signUp({ ...account(), options: { data: { name: d.you } } });
  if (error || !me.user || !me.session) throw error ?? new Error("no session");

  const { data: gid, error: gErr } = await supabase.rpc("create_group", {
    p_name: d.group, p_budget: 5000, p_draw_date: today(), p_gift_date: today(7), p_reveal_mode: "auto",
  });
  if (gErr || !gid) throw gErr ?? new Error("no group");
  const { data: g } = await supabase.from("groups").select("invite_code").eq("id", gid).single();

  const bots = await Promise.all(
    d.bots.map(async ([name, wishes], i) => {
      const b = await bot(name);
      await b.c.rpc("join_group", { p_code: g!.invite_code });
      await b.c.from("wishlist_items").insert(wishes.map((title) => ({ group_id: gid, user_id: b.id, title })));
      if (i === 0) await b.c.from("members").update({ dont_gift: d.dontGift }).eq("group_id", gid).eq("user_id", b.id);
      return b;
    }),
  );

  const res = await runDraw(gid, t);
  if (res.error) throw new Error(res.error);
  // the bots have already thanked their Santas, so the visitor's own "received" opens the gift-day reveal
  await Promise.all(bots.map((b, i) => b.c.rpc("send_thanks", { p_group: gid, p_text: d.thanks[i % d.thanks.length], p_photo: null })));

  const { data: a } = await createAdminClient().from("assignments").select("giver_id").eq("group_id", gid).eq("receiver_id", me.user.id).single();
  const santa = bots.find((b) => b.id === a?.giver_id);
  if (santa) {
    await santa.c.rpc("send_message", { p_group: gid, p_to_santa: false, p_body: d.hello });
    await notify([me.user.id], `🎅 Тайный Санта написал вам в группе «${esc(d.group)}»: ${siteUrl()}/g/${gid}/santa`);
  }
  return gid;
}
