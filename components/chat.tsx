"use client";

import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { loadMessages, sendMessage, type ChatMessage } from "@/app/actions";
import { useLang } from "@/components/i18n";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { dict, fmtTime } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function Chat({ groupId, toSanta, initial, otherName }: { groupId: string; toSanta: boolean; initial: ChatMessage[]; otherName: string }) {
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const bottom = useRef<HTMLDivElement>(null);
  const lang = useLang();
  const t = dict(lang).chat;

  useEffect(() => {
    const reload = () => loadMessages(groupId, toSanta).then(setMessages).catch(() => {});
    // Live: the other side's message lands in our notifications feed (RLS: own rows only) with this
    // chat's path. The messages table itself is never subscribed to: its rows carry giver_id.
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let gone = false;
    supabase.auth.getSession().then(async ({ data }) => {
      if (gone || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      channel = supabase
        .channel(`chat:${groupId}:${toSanta}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${data.session.user.id}` }, (p) => {
          if ((p.new as { url: string | null }).url === location.pathname) reload();
        })
        .subscribe();
    });
    // fallback if the socket drops
    const t = setInterval(() => !document.hidden && reload(), 20000);
    return () => {
      gone = true;
      clearInterval(t);
      if (channel) supabase.removeChannel(channel);
    };
  }, [groupId, toSanta]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  const send = () =>
    start(async () => {
      const res = await sendMessage(groupId, toSanta, text);
      if (res.error) return void toast.error(res.error);
      setText("");
      setMessages(await loadMessages(groupId, toSanta));
    });

  return (
    <div className="space-y-3">
      <div className="max-h-[55vh] min-h-32 space-y-2 overflow-y-auto rounded-xl bg-muted/60 p-3" aria-live="polite">
        {messages.length === 0 &&
          (toSanta ? (
            <p className="py-6 text-center text-sm text-muted-foreground">{t.empty}</p>
          ) : (
            // Giver starts the talk: ready questions fill the field, nothing is sent until they press send.
            <div className="flex flex-wrap justify-center gap-2 py-4">
              {t.suggest.map((q) => (
                <button key={q} type="button" onClick={() => setText(q)} className="h-11 rounded-full bg-card px-4 text-sm hover:bg-muted">
                  {q}
                </button>
              ))}
            </div>
          ))}
        {messages.map((m) => (
          <div key={m.id} className={cn("flex", m.mine ? "justify-end" : "justify-start")}>
            <div className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-sm", m.mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-card")}>
              {!m.mine && <p className="text-xs font-bold opacity-70">{otherName}</p>}
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className="mt-0.5 text-right text-xs tabular-nums opacity-75">
                {fmtTime(m.created_at, lang)}
              </p>
            </div>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) send();
        }}
      >
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (text.trim()) send();
            }
          }}
          rows={1}
          maxLength={2000}
          placeholder={t.placeholder}
          aria-label={t.placeholder}
          className="min-h-11 resize-none"
        />
        <Button type="submit" size="icon" aria-label={t.send} disabled={pending || !text.trim()}>
          <SendHorizontal aria-hidden className="size-5" />
        </Button>
      </form>
    </div>
  );
}
