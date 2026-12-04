import Link from "next/link";
import { deleteGroup, removeExclusion, removeMember } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { GroupForm } from "@/components/group-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getGroup } from "@/lib/group";
import { cn, siteUrl, today } from "@/lib/utils";
import { ActionButton, CopyInvite, DrawButton, ExclusionForm, RevealButton } from "./client";

type Member = { user_id: string; profiles: { name: string; avatar_url: string | null } | null };

export default async function GroupPage({ params }: PageProps<"/g/[id]">) {
  const { id } = await params;
  const { supabase, user, group, isOwner } = await getGroup(id);
  const drawn = !!group.drawn_at;

  const [{ data: membersRaw }, { data: progress }, { data: exclusions }] = await Promise.all([
    supabase.from("members").select("user_id, profiles(name, avatar_url)").eq("group_id", id).order("joined_at"),
    drawn ? supabase.rpc("group_progress", { p_group: id }) : Promise.resolve({ data: null }),
    isOwner && !drawn ? supabase.from("exclusions").select("a, b").eq("group_id", id) : Promise.resolve({ data: null }),
  ]);
  const members = (membersRaw ?? []) as unknown as Member[];
  const nameOf = (uid: string) => members.find((m) => m.user_id === uid)?.profiles?.name ?? "—";
  const p = progress?.[0] as { total: number; bought: number; received: number } | undefined;

  return (
    <div className="space-y-4">
      {drawn ? (
        <Card className="bg-gradient-to-br from-pine to-[oklch(0.35_0.08_160)] text-white ring-0">
          <CardContent className="space-y-3">
            <p className="text-lg font-extrabold">🎉 Жеребьёвка прошла!</p>
            <Link href={`/g/${id}/recipient`} className={cn(buttonVariants({ size: "lg" }), "h-11 w-full bg-white text-base text-pine hover:bg-white/90")}>
              Узнать, кому я дарю 🎁
            </Link>
            {group.revealed_at ? (
              <Link href={`/g/${id}/reveal`} className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 w-full border-white/60 bg-transparent text-base text-white hover:bg-white/10 hover:text-white")}>
                Кто кому дарил ✨
              </Link>
            ) : (
              isOwner &&
              (!group.gift_date || group.gift_date <= today()) && (
                <RevealButton groupId={id} />
              )
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>✉️ Пригласите участников</CardTitle>
            <CardDescription>Отправьте ссылку или код. Вступить можно до жеребьёвки.</CardDescription>
          </CardHeader>
          <CardContent>
            <CopyInvite link={`${siteUrl()}/join/${group.invite_code}`} code={group.invite_code} />
          </CardContent>
        </Card>
      )}

      {p && (
        <Card>
          <CardHeader>
            <CardTitle>📊 Прогресс группы</CardTitle>
            <CardDescription>Только общие цифры — кто кому дарит, не видит никто.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Progress label="Подарки куплены" value={p.bought} total={p.total} color="bg-gold" />
            <Progress label="Подарки получены" value={p.received} total={p.total} color="bg-pine" />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>👥 Участники · {members.length}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {members.map((m) => (
              <li key={m.user_id} className="flex items-center gap-3 py-2.5">
                <Avatar name={m.profiles?.name ?? "?"} url={m.profiles?.avatar_url} size={36} />
                <span className="flex-1 font-semibold">
                  {m.profiles?.name}
                  {m.user_id === user.id && <span className="font-normal text-muted-foreground"> (вы)</span>}
                </span>
                {m.user_id === group.owner_id && <Badge variant="secondary">организатор</Badge>}
                {!drawn && isOwner && m.user_id !== user.id && (
                  <ActionButton action={removeMember.bind(null, id, m.user_id)} confirm={`Удалить ${m.profiles?.name} из группы?`} label="Удалить" />
                )}
              </li>
            ))}
          </ul>
          {!drawn && !isOwner && (
            <div className="mt-3">
              <ActionButton action={removeMember.bind(null, id, user.id)} confirm="Выйти из группы?" label="Выйти из группы" />
            </div>
          )}
        </CardContent>
      </Card>

      {isOwner && !drawn && (
        <>
          <Card className="ring-2 ring-primary/30">
            <CardHeader>
              <CardTitle>🎲 Жеребьёвка</CardTitle>
              <CardDescription>
                Каждый дарит ровно одному и получает от одного. Результат увидит только даритель — даже вы не узнаете чужие пары.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DrawButton groupId={id} count={members.length} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>🚫 Исключения</CardTitle>
              <CardDescription>Пары, которые не должны дарить друг другу (например, супруги).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {exclusions?.length ? (
                <ul className="space-y-2">
                  {exclusions.map((e) => (
                    <li key={e.a + e.b} className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3 py-2 text-sm">
                      <span className="font-semibold">{nameOf(e.a)} ⇄ {nameOf(e.b)}</span>
                      <ActionButton action={removeExclusion.bind(null, id, e.a, e.b)} label="Убрать" />
                    </li>
                  ))}
                </ul>
              ) : null}
              <ExclusionForm groupId={id} members={members.map((m) => ({ id: m.user_id, name: m.profiles?.name ?? "—" }))} />
            </CardContent>
          </Card>

          <details className="rounded-2xl bg-card p-4 ring-1 ring-border">
            <summary className="cursor-pointer font-bold">⚙️ Настройки группы</summary>
            <div className="mt-4 space-y-4">
              <GroupForm group={group} />
              <ActionButton action={deleteGroup.bind(null, id)} confirm="Удалить группу для всех участников?" label="Удалить группу" />
            </div>
          </details>
        </>
      )}
    </div>
  );
}

function Progress({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm font-semibold">
        <span>{label}</span>
        <span>{value} из {total}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
