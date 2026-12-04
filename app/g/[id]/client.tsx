"use client";

import { useActionState, useState, useTransition } from "react";
import { toast } from "sonner";
import { addExclusion, revealGroup, startDraw } from "@/app/actions";
import { FormResult, Submit } from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CopyInvite({ link, code }: { link: string; code: string }) {
  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    toast.success("Скопировано");
  };
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input readOnly value={link} aria-label="Ссылка-приглашение" className="h-10" onFocus={(e) => e.target.select()} />
        <Button size="lg" className="h-10" onClick={() => copy(link)}>Копировать</Button>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Код:</span>
        <button type="button" onClick={() => copy(code)} className="rounded-lg bg-accent px-2.5 py-1 font-mono text-base font-bold tracking-widest">
          {code}
        </button>
        {(
          <Button variant="outline" size="sm" onClick={() => ("share" in navigator ? navigator.share({ title: "Тайный Санта", text: "Присоединяйся к обмену подарками!", url: link }).catch(() => {}) : copy(link))}>
            Поделиться
          </Button>
        )}
      </div>
    </div>
  );
}

export function DrawButton({ groupId, count }: { groupId: string; count: number }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [sure, setSure] = useState(false);
  if (count < 3) return <p className="text-sm text-muted-foreground">Нужно минимум 3 участника — сейчас {count}.</p>;
  return (
    <div className="space-y-2">
      {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{error}</p>}
      {sure ? (
        <div className="flex gap-2">
          <Button
            size="lg"
            className="h-11 flex-1 text-base"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await startDraw(groupId);
                if (res.error) setError(res.error);
                else toast.success("Жеребьёвка проведена! 🎉");
                setSure(false);
              })
            }
          >
            {pending ? "Перемешиваем…" : "Да, провести"}
          </Button>
          <Button size="lg" variant="outline" className="h-11" onClick={() => setSure(false)}>Отмена</Button>
        </div>
      ) : (
        <Button size="lg" className="h-11 w-full text-base" onClick={() => setSure(true)}>
          Провести жеребьёвку ({count} участн.)
        </Button>
      )}
      <p className="text-xs text-muted-foreground">После жеребьёвки состав группы и исключения изменить нельзя.</p>
    </div>
  );
}

export function ExclusionForm({ groupId, members }: { groupId: string; members: { id: string; name: string }[] }) {
  const [state, action] = useActionState(addExclusion.bind(null, groupId), undefined);
  if (members.length < 2) return null;
  const select = "h-10 w-full rounded-lg border border-input bg-background px-2 text-sm";
  return (
    <form action={action} className="space-y-2">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <select name="a" aria-label="Первый участник" className={select} required defaultValue="">
          <option value="" disabled>Кто</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <span aria-hidden>⇄</span>
        <select name="b" aria-label="Второй участник" className={select} required defaultValue="">
          <option value="" disabled>С кем</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <FormResult state={state} success="Исключение добавлено" />
      <Submit variant="secondary" className="w-full">Добавить исключение</Submit>
    </form>
  );
}

/** Small button that calls a bound server action, optionally after confirm(). */
export function ActionButton({ action, label, confirm }: { action: () => Promise<unknown>; label: string; confirm?: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-destructive"
      disabled={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          const res = (await action()) as { error?: string } | undefined;
          if (res?.error) toast.error(res.error);
        });
      }}
    >
      {pending ? "…" : label}
    </Button>
  );
}

export function RevealButton({ groupId }: { groupId: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="lg"
      variant="outline"
      className="h-11 w-full border-white/60 bg-transparent text-base text-white hover:bg-white/10 hover:text-white"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Раскрыть всей группе, кто кому дарил? Отменить нельзя.")) return;
        start(async () => {
          const res = await revealGroup(groupId);
          if (res?.error) toast.error(res.error);
        });
      }}
    >
      {pending ? "Раскрываем…" : "✨ Раскрыть, кто кому дарил"}
    </Button>
  );
}
