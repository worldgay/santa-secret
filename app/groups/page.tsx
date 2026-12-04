import { TreePine } from "lucide-react";
import { IconBadge } from "@/components/icon-badge";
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
  const t = (await getT()).groups;
  const groups = (data ?? []).map((m) => m.groups as unknown as G).filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{t.title}</h1>
        <Link href="/groups/new" className={cn(buttonVariants({ size: "lg" }), "h-10 px-4")}>{t.new}</Link>
      </div>

      {groups.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-center">
            <IconBadge icon={TreePine} size="lg" />
            <p className="mt-3 font-semibold">{t.emptyTitle}</p>
            <p className="text-sm text-muted-foreground">{t.emptyText}</p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {groups.map((g) => (
            <li key={g.id}>
              <Link href={`/g/${g.id}`} className="block rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border transition hover:shadow-md hover:ring-primary/40">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-lg font-bold">{g.name}</p>
                  {g.drawn_at ? <Badge className="bg-pine text-white">{t.drawn}</Badge> : <Badge variant="secondary">{t.collecting}</Badge>}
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
          <p className="font-bold">{t.haveCode}</p>
          <JoinForm />
        </CardContent>
      </Card>
    </div>
  );
}
