import { Gift, PartyPopper } from "lucide-react";
import { IconBadge } from "@/components/icon-badge";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { getGroup } from "@/lib/group";
import { getT } from "@/lib/i18n-server";

type Pair = { giver_name: string; giver_avatar: string | null; receiver_name: string; receiver_avatar: string | null };

export default async function RevealPage({ params }: PageProps<"/g/[id]/reveal">) {
  const { id } = await params;
  const { supabase, group } = await getGroup(id);
  if (!group.revealed_at) redirect(`/g/${id}`);
  const { data } = await supabase.rpc("group_reveal", { p_group: id });
  const pairs = (data ?? []) as Pair[];
  const t = (await getT()).reveal;

  return (
    <div className="space-y-4">
      <div className="text-center">
        <IconBadge icon={PartyPopper} size="lg" />
        <h2 className="mt-2 text-2xl font-extrabold">{t.title}</h2>
        <p className="text-sm text-muted-foreground">{t.thanks}</p>
      </div>
      <ul className="space-y-3">
        {pairs.map((p, i) => (
          <li
            key={p.giver_name + i}
            className="reveal-card flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border"
            style={{ animationDelay: `${i * 0.6}s` }}
          >
            <div className="flex min-w-0 flex-1 flex-col items-center text-center">
              <Avatar name={p.giver_name} url={p.giver_avatar} size={52} />
              <p className="mt-1 truncate text-sm font-bold">{p.giver_name}</p>
            </div>
            <div className="text-center">
              <Gift aria-hidden className="mx-auto size-6 text-primary" />
              <p className="text-xs text-muted-foreground">{t.gives}</p>
            </div>
            <div className="flex min-w-0 flex-1 flex-col items-center text-center">
              <Avatar name={p.receiver_name} url={p.receiver_avatar} size={52} />
              <p className="mt-1 truncate text-sm font-bold">{p.receiver_name}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
