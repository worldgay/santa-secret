import { redirect } from "next/navigation";
import { type Pair, RevealStories } from "@/components/reveal-stories";
import { getGroup, revealOpen } from "@/lib/group";

export default async function RevealPage({ params }: PageProps<"/g/[id]/reveal">) {
  const { id } = await params;
  const { supabase, group } = await getGroup(id);
  if (!revealOpen(group)) redirect(`/g/${id}`);
  const { data } = await supabase.rpc("group_reveal", { p_group: id });
  return <RevealStories pairs={(data ?? []) as Pair[]} />;
}
