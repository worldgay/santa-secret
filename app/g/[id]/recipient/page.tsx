import { EmptyNote } from "@/components/empty-note";
import { loadMessages } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { Chat } from "@/components/chat";
import { StatusToggle } from "@/components/status-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getGroup } from "@/lib/group";
import { fmtMoney } from "@/lib/utils";

export default async function RecipientPage({ params }: PageProps<"/g/[id]/recipient">) {
  const { id } = await params;
  const { supabase, user, group } = await getGroup(id);
  // RLS: only the row where I am the giver is visible
  const { data: a } = await supabase.from("assignments").select("receiver_id, bought, received").match({ group_id: id, giver_id: user.id }).maybeSingle();
  if (!a) return <EmptyNote icon="🕊️" text="Пары для вас нет: ваш получатель удалил аккаунт или вы присоединились после жеребьёвки." />;

  const [{ data: profile }, { data: items }, { data: member }, messages] = await Promise.all([
    supabase.from("profiles").select("name, avatar_url").eq("id", a.receiver_id).single(),
    supabase.from("wishlist_items").select("id, title, comment, url").eq("group_id", id).eq("user_id", a.receiver_id).order("created_at"),
    supabase.from("members").select("dont_gift").match({ group_id: id, user_id: a.receiver_id }).single(),
    loadMessages(id, false),
  ]);
  const name = profile?.name ?? "Получатель";

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-primary to-[oklch(0.42_0.17_22)] px-5 py-6 text-center text-primary-foreground">
          <p className="text-sm opacity-90">Вы — Тайный Санта для</p>
          <div className="mt-3 flex justify-center">
            <Avatar name={name} url={profile?.avatar_url} size={88} />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{name}</p>
          <p className="text-sm opacity-90">Бюджет: {fmtMoney(group.budget)}</p>
        </div>
        <CardContent className="space-y-2 pt-4">
          <StatusToggle groupId={id} kind="bought" value={a.bought} />
          {a.received && <p className="text-center text-sm font-semibold text-pine">🎉 {name} отметил(а), что подарок получен!</p>}
          <p className="text-center text-xs text-muted-foreground">Никому не говорите — это видите только вы 🤫</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>📝 Вишлист</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {items?.length ? (
            <ul className="space-y-2">
              {items.map((w) => (
                <li key={w.id} className="rounded-xl bg-muted p-3">
                  <p className="font-bold">{w.title}</p>
                  {w.comment && <p className="text-sm text-muted-foreground">{w.comment}</p>}
                  {w.url && (
                    <a href={w.url} target="_blank" rel="noopener noreferrer nofollow" className="block truncate text-sm text-primary underline">
                      {w.url}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Вишлист пока пуст — спросите в чате, что хочется.</p>
          )}
          {member?.dont_gift && (
            <div className="rounded-xl bg-destructive/10 p-3 text-sm">
              <p className="font-bold text-destructive">🙅 Не дарить</p>
              <p className="whitespace-pre-wrap">{member.dont_gift}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>💬 Анонимный чат с {name}</CardTitle>
          <CardDescription>{name} видит вас как «Тайный Санта».</CardDescription>
        </CardHeader>
        <CardContent>
          <Chat groupId={id} toSanta={false} initial={messages} otherName={name} />
        </CardContent>
      </Card>
    </div>
  );
}
