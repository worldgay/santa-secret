import { ArrowLeftRight, Check, ShieldCheck } from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { deleteGroup, leaveGroup, removeExclusion, removeMember, removePersonalExclusion } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { Countdown } from "@/components/countdown";
import { GroupForm } from "@/components/group-form";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getGroup, giftDay, revealOpen } from "@/lib/group";
import { getT } from "@/lib/i18n-server";
import { cn, siteUrl } from "@/lib/utils";
import { ActionButton, CopyInvite, DrawButton, ExclusionForm, PersonalExclusionForm, RevealButton } from "./client";

// In anonymous groups the database returns only the code for everyone but me.
type Member = { user_id: string | null; name: string | null; avatar_url: string | null; alias: string; is_me: boolean; is_owner: boolean };

export default async function GroupPage({ params }: PageProps<"/g/[id]">) {
  const { id } = await params;
  const { supabase, group, isOwner } = await getGroup(id);
  const drawn = !!group.drawn_at;
  const tt = await getT();
  const t = tt.group;

  const [{ data: membersRaw }, { data: progress }, { data: exclusions }, { count: visiblePairs }, { data: mine }] = await Promise.all([
    supabase.rpc("group_members", { p_group: id }),
    drawn ? supabase.rpc("group_progress", { p_group: id }) : Promise.resolve({ data: null }),
    isOwner && !drawn && !group.anonymous ? supabase.from("exclusions").select("a, b").eq("group_id", id) : Promise.resolve({ data: null }),
    // live proof for the jury and the organizer: the same query any client could send, under RLS
    drawn ? supabase.from("assignments").select("giver_id", { count: "exact", head: true }).eq("group_id", id) : Promise.resolve({ count: null }),
    !isOwner && !drawn && !group.anonymous && group.self_exclusions ? supabase.from("personal_exclusions").select("other_id").eq("group_id", id) : Promise.resolve({ data: null }),
  ]);
  const members = (membersRaw ?? []) as Member[];
  const label = (m: Member) => m.name ?? t.member(m.alias);
  const nameOf = (uid: string) => members.find((m) => m.user_id === uid)?.name ?? "—";
  const myAlias = members.find((m) => m.is_me)?.alias;
  const p = progress?.[0] as { total: number; bought: number; received: number } | undefined;

  const allIn = !!p && p.total > 0 && p.received === p.total;
  // 0 gathering members, 1 drawn (buying gifts), 2 gift day reached (by date, or everyone already got theirs)
  const stage = !drawn ? 0 : giftDay(group, allIn) ? 2 : 1;
  // Dates are whole days in Almaty (UTC+5, no DST): the draw and gift day start at local midnight.
  const next = !drawn ? group.draw_date : stage === 1 ? group.gift_date : null;
  const target = next && new Date(`${next}T00:00:00+05:00`) > new Date() ? `${next}T00:00:00+05:00` : null;
  // share of the way to gift day, by time: creation -> draw date is the first half, draw -> gift day the second
  const nowMs = new Date().getTime();
  const at = (d: string | null) => (d ? new Date(`${d}T00:00:00+05:00`).getTime() : null);
  const part = (from: number, to: number | null) => (to && to > from ? Math.min(1, Math.max(0, (nowMs - from) / (to - from))) : 0);
  const fill =
    stage === 2 ? 1
    : stage === 1 ? 0.5 + 0.5 * part(new Date(group.drawn_at!).getTime(), at(group.gift_date))
    : 0.5 * part(new Date(group.created_at).getTime(), at(group.draw_date));
  const link = `${siteUrl()}/join/${group.invite_code}`;
  const qr = drawn ? "" : await QRCode.toString(link, { type: "svg", margin: 1, errorCorrectionLevel: "M" });

  return (
    <div className="space-y-4">
      <Stages labels={[tt.groups.collecting, t.drawTitle, tt.groups.gift]} current={allIn ? 3 : stage} fill={fill} />
      {target && <Countdown target={target} label={drawn ? t.untilGift : t.untilDraw} units={t.units} />}
      {drawn ? (
        <Card className="relative overflow-hidden bg-ribbon text-ribbon-foreground ring-0">
          <div aria-hidden className="snow" />
          <CardContent className="relative space-y-3">
            <p className="font-heading text-xl font-bold">{t.drawnTitle}</p>
            {/* One big action per state; "who I give to" is also a tab, so after the reveal it steps aside. */}
            {revealOpen(group, allIn) ? (
              <Link href={`/g/${id}/reveal`} className={cn(buttonVariants({ size: "lg" }), "w-full bg-ribbon-foreground text-ribbon hover:bg-ribbon-foreground/90")}>
                {t.whoGaveWhom}
              </Link>
            ) : (
              <>
                <Link href={`/g/${id}/recipient`} className={cn(buttonVariants({ size: "lg" }), "w-full bg-ribbon-foreground text-ribbon hover:bg-ribbon-foreground/90")}>
                  {t.whoIGive}
                </Link>
                {isOwner && group.reveal_mode === "manual" && stage === 2 && <RevealButton groupId={id} />}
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
            <CopyInvite link={link} code={group.invite_code} qr={qr} />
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
            {visiblePairs !== null && (
              <div className="flex gap-3 rounded-lg bg-muted px-3 py-2.5 text-sm">
                <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-pine" />
                <p>
                  <span className="font-semibold">{t.privacyTitle}.</span> {t.privacyRows(visiblePairs, p.total)}{" "}
                  <span className="text-muted-foreground">{isOwner ? t.privacyOwner : t.privacyMember}</span>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t.members} · {members.length}</CardTitle>
          {group.anonymous && <CardDescription>{t.anonNote} {myAlias && t.yourCode(myAlias)}</CardDescription>}
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {members.map((m) => (
              <li key={m.alias} className="flex items-center gap-3 py-2.5">
                <Avatar name={m.name ?? "#"} url={m.avatar_url} size={36} />
                <span className="flex-1 font-semibold">
                  {label(m)}
                  {m.is_me && <span className="font-normal text-muted-foreground">{t.you}</span>}
                </span>
                {m.is_owner && <Badge variant="secondary">{t.organizer}</Badge>}
                {!drawn && isOwner && !m.is_me && (
                  <ActionButton action={removeMember.bind(null, id, m.alias)} confirm={t.removeMember(label(m))} label={tt.remove} />
                )}
              </li>
            ))}
          </ul>
          {!drawn && !isOwner && (
            <div className="mt-3">
              <ActionButton action={leaveGroup.bind(null, id)} confirm={t.leaveConfirm} label={t.leave} />
            </div>
          )}
        </CardContent>
      </Card>

      {mine && (
        <Card>
          <CardHeader>
            <CardTitle>{t.mineTitle}</CardTitle>
            <CardDescription>{t.mineDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {mine.length > 0 && (
              <ul className="space-y-2">
                {mine.map((e) => (
                  <li key={e.other_id} className="flex items-center justify-between gap-2 rounded-lg bg-muted py-1 pl-3 pr-1 text-sm font-semibold">
                    {nameOf(e.other_id)}
                    <ActionButton action={removePersonalExclusion.bind(null, id, e.other_id)} label={t.unexclude} />
                  </li>
                ))}
              </ul>
            )}
            {mine.length < 2 && (
              <PersonalExclusionForm
                groupId={id}
                members={members.filter((m) => !m.is_me && !mine.some((e) => e.other_id === m.user_id)).map((m) => ({ id: m.user_id!, name: label(m) }))}
              />
            )}
          </CardContent>
        </Card>
      )}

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

          {!group.anonymous && <Card>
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
              <ExclusionForm groupId={id} members={members.map((m) => ({ id: m.user_id!, name: label(m) }))} />
            </CardContent>
          </Card>}

          <details className="rounded-xl bg-card px-4">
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

/**
 * Stage strip: three points on one track. The solid part grows with time: from creation to the
 * draw date over the first half, from the draw to gift day over the second; the rest is dashed.
 */
function Stages({ labels, current, fill }: { labels: string[]; current: number; fill: number }) {
  const pct = Math.round(fill * 100);
  return (
    <div className="px-12 sm:px-14">
      <ol className="relative h-16">
        <span aria-hidden className="absolute inset-x-0 top-[1.125rem] border-t-2 border-dashed border-border" />
        <span
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={labels[Math.min(current, labels.length - 1)]}
          className="absolute left-0 top-[1.125rem] h-1.5 -translate-y-1/2 rounded-full bg-primary transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{ width: `${pct}%` }}
        />
        {labels.map((label, i) => {
          const done = i < current;
          const now = i === current;
          return (
            <li
              key={label}
              aria-current={now ? "step" : undefined}
              className="absolute top-0 flex w-max -translate-x-1/2 flex-col items-center gap-1.5 text-center"
              style={{ left: `${i * 50}%` }}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-9 place-items-center rounded-full text-sm font-bold",
                  done && "bg-primary text-primary-foreground",
                  now && "bg-card text-primary ring-2 ring-primary",
                  !done && !now && "bg-muted text-muted-foreground",
                )}
              >
                {done ? <Check className="size-5" strokeWidth={2.5} /> : i + 1}
              </span>
              <span className={cn("text-xs leading-tight", now ? "font-bold text-foreground" : "text-muted-foreground")}>{label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
