import { Hourglass } from "lucide-react";
import { EmptyNote } from "@/components/empty-note";
import { loadMessages } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { Chat } from "@/components/chat";
import { StatusToggle } from "@/components/status-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getGroup } from "@/lib/group";
import { getT } from "@/lib/i18n-server";

export default async function SantaPage({ params }: PageProps<"/g/[id]/santa">) {
  const { id } = await params;
  const { supabase, group } = await getGroup(id);
  const [{ data }, messages] = await Promise.all([supabase.rpc("my_santa", { p_group: id }), loadMessages(id, true)]);
  const me = data?.[0] as { received: boolean; my_alias: string; santa_name: string | null; santa_avatar: string | null } | undefined;
  const tt = await getT();
  const t = tt.santa;
  if (!me) return <EmptyNote icon={Hourglass} text={t.none} />;

  return (
    <div className="space-y-4">
      <Card className="text-center">
        <CardContent className="space-y-3 py-2">
          <h2 className="text-xl font-bold">{t.have}</h2>
          <p className="text-sm text-muted-foreground">{t.desc}</p>
          <StatusToggle groupId={id} kind="received" value={me.received} />
          {me.santa_name && (
            <div className="flex items-center justify-center gap-2 pt-1">
              {!group.anonymous && <Avatar name={me.santa_name} url={me.santa_avatar} size={32} />}
              <p className="font-semibold">{t.santaIs(me.santa_name)}</p>
            </div>
          )}
          {group.anonymous && <p className="text-xs text-muted-foreground">{t.yourCode(me.my_alias)}</p>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t.chatTitle}</CardTitle>
          <CardDescription>{t.chatDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          <Chat groupId={id} toSanta initial={messages} otherName={tt.appName} />
        </CardContent>
      </Card>
    </div>
  );
}
