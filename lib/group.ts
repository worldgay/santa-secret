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
  revealed_at: string | null;
};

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
