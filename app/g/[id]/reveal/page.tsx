import { redirect } from "next/navigation";
import { type Pair, RevealStories } from "@/components/reveal-stories";
import { getGroup, revealOpen } from "@/lib/group";
import { thanksUrls } from "@/lib/thanks";

type Row = Omit<Pair, "photo_url"> & { thanks_photo: string | null };

export default async function RevealPage({ params }: PageProps<"/g/[id]/reveal">) {
  const { id } = await params;
  const { supabase, group } = await getGroup(id);
  if (!revealOpen(group)) redirect(`/g/${id}`);
  const { data } = await supabase.rpc("group_reveal", { p_group: id });
  const rows = (data ?? []) as Row[];
  // storage lets members open thank-you photos only once the reveal is open
  const urls = await thanksUrls(supabase, rows.map((r) => r.thanks_photo));
  const pairs: Pair[] = rows.map(({ thanks_photo, ...r }) => ({ ...r, photo_url: thanks_photo ? urls[thanks_photo] ?? null : null }));
  return <RevealStories pairs={pairs} />;
}
