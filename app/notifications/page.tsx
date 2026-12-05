import { Bell } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { fmtTime } from "@/lib/i18n";
import { getLang, getT } from "@/lib/i18n-server";
import { requireUser } from "@/lib/supabase/server";
import { MarkRead } from "./mark-read";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: `${t.notif.title} · ${t.appName}` };
}

type Row = { id: number; body: string; url: string | null; read: boolean; created_at: string };

export default async function NotificationsPage() {
  const { supabase } = await requireUser();
  const [t, lang] = [(await getT()).notif, await getLang()];
  const { data } = await supabase.from("notifications").select("id, body, url, read, created_at").order("id", { ascending: false }).limit(50);
  const rows = (data ?? []) as Row[];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t.title}</h1>
      {rows.some((r) => !r.read) && <MarkRead />}
      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl bg-card px-6 py-10 text-center text-muted-foreground">
          <Bell aria-hidden className="size-8" />
          <p>{t.empty}</p>
        </div>
      ) : (
        <ul className="divide-y rounded-xl bg-card">
          {rows.map((r) => {
            const inner = (
              <>
                <span aria-hidden className={`mt-2 size-2 shrink-0 rounded-full ${r.read ? "bg-transparent" : "bg-primary"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block whitespace-pre-line">{r.body}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{fmtTime(r.created_at, lang)}</span>
                </span>
              </>
            );
            return (
              <li key={r.id}>
                {r.url ? (
                  <Link href={r.url} className="flex gap-3 px-4 py-3 hover:bg-muted/50">{inner}</Link>
                ) : (
                  <div className="flex gap-3 px-4 py-3">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
