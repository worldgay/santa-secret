import { Hourglass, VenetianMask } from "lucide-react";
import { IconBadge } from "@/components/icon-badge";
import { EmptyNote } from "@/components/empty-note";
import { loadMessages } from "@/app/actions";
import { Chat } from "@/components/chat";
import { StatusToggle } from "@/components/status-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getGroup } from "@/lib/group";
import { getT } from "@/lib/i18n-server";

export default async function SantaPage({ params }: PageProps<"/g/[id]/santa">) {
  const { id } = await params;
  const { supabase } = await getGroup(id);
  const [{ data }, messages] = await Promise.all([supabase.rpc("my_santa", { p_group: id }), loadMessages(id, true)]);
  const me = data?.[0] as { received: boolean } | undefined;
  const tt = await getT();
  const t = tt.santa;
  if (!me) return <EmptyNote icon={Hourglass} text={t.none} />;

  return (
    <div className="space-y-4">
      <Card className="text-center">
        <CardContent className="space-y-3 py-2">
          <IconBadge icon={VenetianMask} size="lg" />
          <p className="text-lg font-extrabold">{t.have}</p>
          <p className="text-sm text-muted-foreground">{t.desc}</p>
          <StatusToggle groupId={id} kind="received" value={me.received} />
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
