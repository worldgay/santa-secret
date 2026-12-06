"use client";

import { ArrowLeftRight, Download, QrCode, Share2, Trash2 } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { toast } from "sonner";
import { addExclusion, addPersonalExclusion, revealGroup, startDraw } from "@/app/actions";
import { FormResult, Submit } from "@/components/form-bits";
import { useT } from "@/components/i18n";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CopyInvite({ link, code, qr }: { link: string; code: string; qr: string }) {
  const tt = useT();
  const t = tt.group;
  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    toast.success(t.copied);
  };
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input readOnly value={link} aria-label={t.inviteAria} onFocus={(e) => e.target.select()} />
        <Button variant="secondary" onClick={() => copy(link)}>{t.copy}</Button>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">{t.code}</span>
        <button type="button" onClick={() => copy(code)} className="h-11 rounded-lg bg-accent px-3 font-mono text-base font-bold tracking-widest text-accent-foreground">
          {code}
        </button>
        <Button variant="outline" className="ml-auto" onClick={() => ("share" in navigator ? navigator.share({ title: tt.appName, text: t.shareText, url: link }).catch(() => {}) : copy(link))}>
          <Share2 aria-hidden data-icon="inline-start" />
          {t.share}
        </Button>
      </div>
      {/* QR for a room full of people: point a phone at the screen or print it. Always dark on white for scanners. */}
      <details className="group/qr">
        <summary className="flex h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-full px-3 -ml-3 text-sm font-semibold text-primary hover:bg-accent [&::-webkit-details-marker]:hidden">
          <QrCode aria-hidden className="size-4" />
          {t.qrShow}
        </summary>
        <div className="mt-2 flex flex-col items-center gap-3">
          <div role="img" aria-label={t.qrAlt} className="w-56 rounded-xl bg-white p-3 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
          <a
            href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr)}`}
            download={`invite-${code}.svg`}
            className={buttonVariants({ variant: "secondary" })}
          >
            <Download aria-hidden data-icon="inline-start" />
            {t.qrDownload}
          </a>
        </div>
      </details>
    </div>
  );
}

export function DrawButton({ groupId, count }: { groupId: string; count: number }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [sure, setSure] = useState(false);
  const tt = useT();
  const t = tt.group;
  if (count < 3) return <p className="text-sm text-muted-foreground">{t.needThree(count)}</p>;
  return (
    <div className="space-y-2">
      {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{error}</p>}
      {sure ? (
        // Confirm row: cancel first, the committing action last (right), as in HIG and Carbon dialogs.
        <div className="flex gap-2">
          <Button size="lg" variant="outline" disabled={pending} onClick={() => setSure(false)}>{tt.cancel}</Button>
          <Button
            size="lg"
            className="flex-1"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await startDraw(groupId);
                if (res.error) setError(res.error);
                else toast.success(t.drawDone);
                setSure(false);
              })
            }
          >
            {pending ? t.drawing : t.drawYes}
          </Button>
        </div>
      ) : (
        <Button size="lg" className="w-full" onClick={() => setSure(true)}>
          {t.runDraw(count)}
        </Button>
      )}
      <p className="text-sm text-muted-foreground">{t.drawLock}</p>
    </div>
  );
}

export function ExclusionForm({ groupId, members }: { groupId: string; members: { id: string; name: string }[] }) {
  const [state, action] = useActionState(addExclusion.bind(null, groupId), undefined);
  const t = useT().group;
  if (members.length < 2) return null;
  const select = "h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-base md:text-sm";
  return (
    <form action={action} className="space-y-2">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <select name="a" aria-label={t.firstAria} className={select} required defaultValue="">
          <option value="" disabled>{t.who}</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <ArrowLeftRight aria-hidden className="size-4 text-muted-foreground" />
        <select name="b" aria-label={t.secondAria} className={select} required defaultValue="">
          <option value="" disabled>{t.withWhom}</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <FormResult state={state} success={t.exclAdded} />
      <Submit variant="secondary" className="w-full">{t.exclAdd}</Submit>
    </form>
  );
}

/** A participant's own "rather not draw" pick (up to two, private). */
export function PersonalExclusionForm({ groupId, members }: { groupId: string; members: { id: string; name: string }[] }) {
  const [state, action] = useActionState(addPersonalExclusion.bind(null, groupId), undefined);
  const t = useT().group;
  if (members.length === 0) return null;
  return (
    <form action={action} className="space-y-2">
      <select name="other" aria-label={t.minePick} required defaultValue="" className="h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-base md:text-sm">
        <option value="" disabled>{t.minePick}</option>
        {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
      <FormResult state={state} success={t.mineAdded} />
      <Submit variant="secondary" className="w-full">{t.mineAdd}</Submit>
    </form>
  );
}

/** Small button that calls a bound server action, optionally after confirm(). */
export function ActionButton({ action, label, confirm, icon }: { action: () => Promise<unknown>; label: string; confirm?: string; icon?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size={icon ? "icon" : "sm"}
      aria-label={icon ? label : undefined}
      title={icon ? label : undefined}
      className={icon ? "-my-1 text-muted-foreground hover:text-destructive" : "text-destructive hover:text-destructive"}
      disabled={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          const res = (await action()) as { error?: string } | undefined;
          if (res?.error) toast.error(res.error);
        });
      }}
    >
      {pending ? "…" : icon ? <Trash2 aria-hidden className="size-4" /> : label}
    </Button>
  );
}

export function RevealButton({ groupId }: { groupId: string }) {
  const [pending, start] = useTransition();
  const t = useT().group;
  return (
    <Button
      variant="ghost"
      className="w-full text-inherit underline underline-offset-4 hover:bg-current/10 hover:text-inherit dark:hover:bg-current/10"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(t.revealConfirm)) return;
        start(async () => {
          const res = await revealGroup(groupId);
          if (res?.error) toast.error(res.error);
        });
      }}
    >
      {pending ? t.revealing : t.reveal}
    </Button>
  );
}
