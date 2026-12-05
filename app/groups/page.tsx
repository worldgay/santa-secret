import { Plus } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/supabase/server";
import { fmtDate, fmtMoney } from "@/lib/i18n";
import { getLang, getT } from "@/lib/i18n-server";
import { cn } from "@/lib/utils";
import { JoinForm } from "./join-form";

type G = { id: string; name: string; budget: number | null; gift_date: string | null; drawn_at: string | null; owner_id: string };

export default async function GroupsPage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("members")
    .select("groups(id, name, budget, gift_date, drawn_at, owner_id)")
    .eq("user_id", user.id)
    .order("joined_at", { ascending: false });
  const lang = await getLang();
  const tt = await getT();
  const t = tt.groups;
  const groups = (data ?? []).map((m) => m.groups as unknown as G).filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.title}</h1>
        {groups.length > 0 && (
          <Link href="/groups/new" className={cn(buttonVariants(), "max-sm:hidden")}>
            <Plus aria-hidden data-icon="inline-start" />
            {t.new}
          </Link>
        )}
      </div>
      {groups.length > 0 && (
        // Phones: the main action sits at the bottom, within thumb reach.
        <div data-bottom-tabs className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
          <Link href="/groups/new" className={cn(buttonVariants({ size: "lg" }), "w-full")}>
            <Plus aria-hidden data-icon="inline-start" />
            {t.new}
          </Link>
        </div>
      )}

      {groups.length === 0 ? (
        // Empty state carries the one primary action instead of the header button.
        <Card>
          <CardContent className="space-y-4 py-2">
            <div>
              <p className="font-heading text-lg font-semibold">{t.emptyTitle}</p>
              <p className="text-sm text-muted-foreground">{t.emptyText}</p>
            </div>
            <Link href="/groups/new" className={cn(buttonVariants({ size: "lg" }), "w-full")}>{tt.groupForm.create}</Link>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {groups.map((g) => (
            <li key={g.id}>
              <Link href={`/g/${g.id}`} className="block rounded-xl bg-card p-4 ring-1 ring-foreground/10 transition-colors hover:ring-primary/50 active:bg-muted">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-heading text-lg font-semibold">{g.name}</p>
                  {g.drawn_at ? <Badge className="bg-pine text-primary-foreground">{t.drawn}</Badge> : <Badge variant="secondary">{t.collecting}</Badge>}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t.budget}: {fmtMoney(g.budget, lang)} · {t.gift}: {fmtDate(g.gift_date, lang)}
                  {g.owner_id === user.id && t.youOwner}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Card>
        <CardContent className="space-y-2">
          <p className="font-heading font-semibold">{t.haveCode}</p>
          <JoinForm />
        </CardContent>
      </Card>
    </div>
  );
}
