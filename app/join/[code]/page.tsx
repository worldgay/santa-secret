import { Gift, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JoinForm } from "@/app/groups/join-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, fmtMoney } from "@/lib/i18n";
import { getLang, getT } from "@/lib/i18n-server";
import { cn } from "@/lib/utils";

export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/login?mode=register&next=/join/${encodeURIComponent(code)}`);

  const lang = await getLang();
  const tt = await getT();
  const t = tt.join;
  const { data } = await supabase.rpc("group_preview", { p_code: code });
  const g = data?.[0];
  if (!g) {
    return (
      <Card>
        <CardContent className="py-6 text-center">
          <p className="font-bold">{t.notFound}</p>
          <p className="text-sm text-muted-foreground">{t.notFoundHint}</p>
          <Link className={cn(buttonVariants({ variant: "outline" }), "mt-4")} href="/groups">{t.toGroups}</Link>
        </CardContent>
      </Card>
    );
  }
  if (g.already_member) redirect(`/g/${g.id}`);

  const facts = [
    [tt.groups.budget, fmtMoney(g.budget, lang)],
    [t.draw, fmtDate(g.draw_date, lang)],
    [tt.groups.gift, fmtDate(g.gift_date, lang)],
  ];

  // Invitation as a gift tag: wax seal on top, perforated inner edge, facts in one row.
  return (
    <article className="relative mx-auto mt-6 max-w-md rounded-3xl bg-card p-2 shadow-sm ring-1 ring-border">
      <span aria-hidden className="absolute -top-5 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full bg-primary text-primary-foreground shadow-md ring-4 ring-background">
        <Gift className="size-5" strokeWidth={2} />
      </span>
      <div className="space-y-6 rounded-[1.25rem] border border-dashed border-primary/30 px-5 pb-5 pt-9 text-center">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{t.invites(g.owner_name)}</p>
          <h1 className="text-3xl font-bold text-primary">{g.name}</h1>
        </div>
        <dl className="grid grid-cols-3 divide-x divide-border text-sm">
          {facts.map(([k, v]) => (
            <div key={k} className="px-1">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
          <Users aria-hidden className="size-4" />
          {t.members(g.member_count)}
        </p>
        {g.drawn ? <p className="font-semibold text-destructive">{t.closed}</p> : <JoinForm code={code} />}
      </div>
    </article>
  );
}
