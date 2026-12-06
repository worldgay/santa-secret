import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { runDueDraws } from "@/lib/run-draw";
import { requireUser } from "@/lib/supabase/server";
import { today } from "@/lib/utils";

export type Group = {
  id: string;
  name: string;
  budget: number | null;
  draw_date: string | null;
  gift_date: string | null;
  invite_code: string;
  owner_id: string;
  drawn_at: string | null;
  created_at: string;
  revealed_at: string | null;
  reveal_mode: RevealMode;
  anonymous: boolean;
  self_exclusions: boolean;
};

export const REVEAL_MODES = ["manual", "auto", "personal", "off"] as const;
export type RevealMode = (typeof REVEAL_MODES)[number];

/** Whether "who gave whom" is open to the group (the database checks the same rule). */
export const revealOpen = (g: Group, allReceived = false) =>
  (g.reveal_mode === "manual" && !!g.revealed_at) || (g.reveal_mode === "auto" && giftDay(g, allReceived));

/** Gift day: the date has come, or every gift is already marked received (the database checks the same rule). */
export const giftDay = (g: Group, allReceived = false) =>
  !!g.drawn_at && (!g.gift_date || g.gift_date <= today() || allReceived);

/** Group visible to the current member (RLS), with auto-draw once the date has come. */
export const getGroup = cache(async (id: string) => {
  const { supabase, user } = await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const load = () => supabase.from("groups").select("*").eq("id", id).maybeSingle<Group>();
  let { data: group } = await load();
  if (!group) notFound();
  if (!group.drawn_at && group.draw_date && group.draw_date <= today()) {
    await runDueDraws(id);
    group = (await load()).data ?? group;
  }
  return { supabase, user, group, isOwner: group.owner_id === user.id };
});
