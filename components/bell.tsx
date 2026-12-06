"use client";

import { Bell as BellIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useT } from "@/components/i18n";
import { createClient } from "@/lib/supabase/client";

/** Header bell: unread count from the server, live increments over Realtime (RLS lets only the owner receive rows). */
export function Bell({ uid, unread }: { uid: string; unread: number }) {
  const t = useT().notif;
  const [count, setCount] = useState(unread);

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let gone = false;
    // Join with the user's token, not the anon key: otherwise RLS hides every row from the channel.
    supabase.auth.getSession().then(async ({ data }) => {
      if (gone || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      channel = supabase
        .channel(`bell:${uid}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${uid}` }, (p) => {
          const n = p.new as { body: string; url: string | null };
          setCount((c) => c + 1);
          if (n.url !== location.pathname) toast(n.body); // the open chat shows the message itself
        })
        .subscribe();
    });
    return () => {
      gone = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [uid]);

  return (
    <Link href="/notifications" aria-label={t.aria(count)} className="relative grid size-11 place-items-center rounded-full text-muted-foreground hover:text-foreground">
      <BellIcon aria-hidden className="size-5" />
      {count > 0 && (
        <span aria-hidden className="absolute right-1 top-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[0.6875rem] font-bold leading-none text-primary-foreground">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
