import Link from "next/link";
import { redirect } from "next/navigation";
import { JoinForm } from "@/app/groups/join-form";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, fmtMoney } from "@/lib/utils";

export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/login?mode=register&next=/join/${encodeURIComponent(code)}`);

  const { data } = await supabase.rpc("group_preview", { p_code: code });
  const g = data?.[0];
  if (!g) {
    return (
      <Card>
        <CardContent className="py-6 text-center">
          <p className="text-4xl" aria-hidden>🔍</p>
          <p className="mt-2 font-bold">Приглашение не найдено</p>
          <p className="text-sm text-muted-foreground">Проверьте ссылку или код у организатора.</p>
          <Link className="mt-3 inline-block text-primary underline" href="/groups">К моим группам</Link>
        </CardContent>
      </Card>
    );
  }
  if (g.already_member) redirect(`/g/${g.id}`);

  return (
    <Card>
      <CardContent className="space-y-4 py-2 text-center">
        <p className="text-5xl" aria-hidden>🎁</p>
        <div>
          <p className="text-sm text-muted-foreground">{g.owner_name} приглашает вас в группу</p>
          <h1 className="text-2xl font-extrabold">{g.name}</h1>
        </div>
        <dl className="grid grid-cols-3 gap-2 text-sm">
          <div className="rounded-xl bg-muted p-2"><dt className="text-muted-foreground">Бюджет</dt><dd className="font-bold">{fmtMoney(g.budget)}</dd></div>
          <div className="rounded-xl bg-muted p-2"><dt className="text-muted-foreground">Жеребьёвка</dt><dd className="font-bold">{fmtDate(g.draw_date)}</dd></div>
          <div className="rounded-xl bg-muted p-2"><dt className="text-muted-foreground">Вручение</dt><dd className="font-bold">{fmtDate(g.gift_date)}</dd></div>
        </dl>
        <p className="text-sm text-muted-foreground">Участников: {g.member_count}</p>
        {g.drawn ? <p className="font-semibold text-destructive">Жеребьёвка уже прошла — вступить нельзя.</p> : <JoinForm code={code} />}
      </CardContent>
    </Card>
  );
}
