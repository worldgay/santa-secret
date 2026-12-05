import { ArrowLeftRight, Check } from "lucide-react";
import Link from "next/link";
import { deleteGroup, removeExclusion, removeMember } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { GroupForm } from "@/components/group-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getGroup } from "@/lib/group";
import { getT } from "@/lib/i18n-server";
import { cn, siteUrl, today } from "@/lib/utils";
import { ActionButton, CopyInvite, DrawButton, ExclusionForm, RevealButton } from "./client";

type Member = { user_id: string; profiles: { name: string; avatar_url: string | null } | null };

export default async function GroupPage({ params }: PageProps<"/g/[id]">) {
  const { id } = await params;
  const { supabase, user, group, isOwner } = await getGroup(id);
  const drawn = !!group.drawn_at;
  const tt = await getT();
  const t = tt.group;

  const [{ data: membersRaw }, { data: progress }, { data: exclusions }] = await Promise.all([
    supabase.from("members").select("user_id, profiles(name, avatar_url)").eq("group_id", id).order("joined_at"),
    drawn ? supabase.rpc("group_progress", { p_group: id }) : Promise.resolve({ data: null }),
    isOwner && !drawn ? supabase.from("exclusions").select("a, b").eq("group_id", id) : Promise.resolve({ data: null }),
  ]);
  const members = (membersRaw ?? []) as unknown as Member[];
  const nameOf = (uid: string) => members.find((m) => m.user_id === uid)?.profiles?.name ?? "—";
  const p = progress?.[0] as { total: number; bought: number; received: number } | undefined;

  // 0 gathering members, 1 drawn (buying gifts), 2 gift day reached
  const stage = !drawn ? 0 : group.gift_date && group.gift_date <= today() ? 2 : 1;

  return (
    <div className="space-y-4">
      <Stages labels={[tt.groups.collecting, t.drawTitle, tt.groups.gift]} current={stage} />
      {drawn ? (
        <Card className="bg-ribbon text-ribbon-foreground ring-0">
          <CardContent className="space-y-3">
            <p className="font-heading text-xl font-bold">{t.drawnTitle}</p>
            {/* One big action per state; "who I give to" is also a tab, so after the reveal it steps aside. */}
            {group.revealed_at ? (
              <Link href={`/g/${id}/reveal`} className={cn(buttonVariants({ size: "lg" }), "w-full bg-ribbon-foreground text-ribbon hover:bg-ribbon-foreground/90")}>
                {t.whoGaveWhom}
              </Link>
            ) : (
              <>
                <Link href={`/g/${id}/recipient`} className={cn(buttonVariants({ size: "lg" }), "w-full bg-ribbon-foreground text-ribbon hover:bg-ribbon-foreground/90")}>
                  {t.whoIGive}
                </Link>
                {isOwner && (!group.gift_date || group.gift_date <= today()) && <RevealButton groupId={id} />}
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{t.inviteTitle}</CardTitle>
            <CardDescription>{t.inviteDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <CopyInvite link={`${siteUrl()}/join/${group.invite_code}`} code={group.invite_code} />
          </CardContent>
        </Card>
      )}

      {p && (
        <Card>
          <CardHeader>
            <CardTitle>{t.progressTitle}</CardTitle>
            <CardDescription>{t.progressDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Progress label={t.bought} value={p.bought} total={p.total} of={t.of(p.bought, p.total)} color="bg-pine" />
            <Progress label={t.received} value={p.received} total={p.total} of={t.of(p.received, p.total)} color="bg-pine" />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t.members} · {members.length}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {members.map((m) => (
              <li key={m.user_id} className="flex items-center gap-3 py-2.5">
                <Avatar name={m.profiles?.name ?? "?"} url={m.profiles?.avatar_url} size={36} />
                <span className="flex-1 font-semibold">
                  {m.profiles?.name}
                  {m.user_id === user.id && <span className="font-normal text-muted-foreground">{t.you}</span>}
                </span>
                {m.user_id === group.owner_id && <Badge variant="secondary">{t.organizer}</Badge>}
                {!drawn && isOwner && m.user_id !== user.id && (
                  <ActionButton action={removeMember.bind(null, id, m.user_id)} confirm={t.removeMember(m.profiles?.name ?? "")} label={tt.remove} />
                )}
              </li>
            ))}
          </ul>
          {!drawn && !isOwner && (
            <div className="mt-3">
              <ActionButton action={removeMember.bind(null, id, user.id)} confirm={t.leaveConfirm} label={t.leave} />
            </div>
          )}
        </CardContent>
      </Card>

      {isOwner && !drawn && (
        <>
          <Card className="ring-2 ring-primary/30">
            <CardHeader>
              <CardTitle>{t.drawTitle}</CardTitle>
              <CardDescription>
                {t.drawDesc}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DrawButton groupId={id} count={members.length} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.exclTitle}</CardTitle>
              <CardDescription>{t.exclDesc}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {exclusions?.length ? (
                <ul className="space-y-2">
                  {exclusions.map((e) => (
                    <li key={e.a + e.b} className="flex items-center justify-between gap-2 rounded-lg bg-muted py-1 pl-3 pr-1 text-sm">
                      <span className="flex min-w-0 items-center gap-1.5 font-semibold">{nameOf(e.a)}<ArrowLeftRight aria-hidden className="size-4 shrink-0 text-muted-foreground" /><span className="sr-only">, </span>{nameOf(e.b)}</span>
                      <ActionButton action={removeExclusion.bind(null, id, e.a, e.b)} label={t.unexclude} />
                    </li>
                  ))}
                </ul>
              ) : null}
              <ExclusionForm groupId={id} members={members.map((m) => ({ id: m.user_id, name: m.profiles?.name ?? "—" }))} />
            </CardContent>
          </Card>

          <details className="rounded-xl bg-card px-4 ring-1 ring-foreground/10">
            <summary className="flex min-h-12 cursor-pointer items-center font-heading font-semibold">{t.settings}</summary>
            <div className="space-y-4 pb-4">
              <GroupForm group={group} />
              <ActionButton action={deleteGroup.bind(null, id)} confirm={t.deleteConfirm} label={t.deleteGroup} />
            </div>
          </details>
        </>
      )}
    </div>
  );
}

function Progress({ label, value, total, of, color }: { label: string; value: number; total: number; of: string; color: string }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm font-semibold">
        <span>{label}</span>
        <span>{of}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Stages({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="grid grid-cols-3 gap-2">
      {labels.map((label, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={label} aria-current={now ? "step" : undefined} className="relative flex flex-col items-center gap-1.5 text-center">
            {i > 0 && (
              <span aria-hidden className={cn("absolute right-1/2 top-3.5 h-0.5 w-[calc(100%+0.5rem)]", i <= current ? "bg-primary" : "bg-border")} />
            )}
            <span
              aria-hidden
              className={cn(
                "relative grid size-7 place-items-center rounded-full text-xs font-bold",
                done && "bg-primary text-primary-foreground",
                now && "bg-card text-primary ring-2 ring-primary",
                !done && !now && "bg-muted text-muted-foreground",
              )}
            >
              {done ? <Check className="size-4" strokeWidth={2.5} /> : i + 1}
            </span>
            <span className={cn("text-xs leading-tight", now ? "font-bold text-foreground" : "text-muted-foreground")}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
