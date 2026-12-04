import { EmptyNote } from "@/components/empty-note";
import { loadMessages } from "@/app/actions";
import { Chat } from "@/components/chat";
import { StatusToggle } from "@/components/status-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getGroup } from "@/lib/group";

export default async function SantaPage({ params }: PageProps<"/g/[id]/santa">) {
  const { id } = await params;
  const { supabase } = await getGroup(id);
  const [{ data }, messages] = await Promise.all([supabase.rpc("my_santa", { p_group: id }), loadMessages(id, true)]);
  const me = data?.[0] as { received: boolean } | undefined;
  if (!me) return <EmptyNote icon="🕊️" text="У вас пока нет Тайного Санты: возможно, он удалил аккаунт." />;

  return (
    <div className="space-y-4">
      <Card className="text-center">
        <CardContent className="space-y-3 py-2">
          <p className="text-6xl" aria-hidden>🎅</p>
          <p className="text-lg font-extrabold">У вас есть Тайный Санта!</p>
          <p className="text-sm text-muted-foreground">Кто это — секрет. Получили подарок? Отметьте, чтобы Санта порадовался.</p>
          <StatusToggle groupId={id} kind="received" value={me.received} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>💬 Чат с Тайным Сантой</CardTitle>
          <CardDescription>Санта знает, кто вы. Вы — нет. Подскажите размер или любимый цвет.</CardDescription>
        </CardHeader>
        <CardContent>
          <Chat groupId={id} toSanta initial={messages} otherName="Тайный Санта" />
        </CardContent>
      </Card>
    </div>
  );
}
