import { Gift, SearchX } from "lucide-react";
import { IconBadge } from "@/components/icon-badge";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JoinForm } from "@/app/groups/join-form";
import { Card, CardContent } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, fmtMoney } from "@/lib/i18n";
import { getLang, getT } from "@/lib/i18n-server";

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
          <IconBadge icon={SearchX} size="lg" />
          <p className="mt-2 font-bold">{t.notFound}</p>
          <p className="text-sm text-muted-foreground">{t.notFoundHint}</p>
          <Link className="mt-3 inline-block text-primary underline" href="/groups">{t.toGroups}</Link>
        </CardContent>
      </Card>
    );
  }
  if (g.already_member) redirect(`/g/${g.id}`);

  return (
    <Card>
      <CardContent className="space-y-4 py-2 text-center">
        <IconBadge icon={Gift} size="lg" />
        <div>
          <p className="text-sm text-muted-foreground">{t.invites(g.owner_name)}</p>
          <h1 className="text-2xl font-extrabold">{g.name}</h1>
        </div>
        <dl className="grid grid-cols-3 gap-2 text-sm">
          <div className="rounded-xl bg-muted p-2"><dt className="text-muted-foreground">{tt.groups.budget}</dt><dd className="font-bold">{fmtMoney(g.budget, lang)}</dd></div>
          <div className="rounded-xl bg-muted p-2"><dt className="text-muted-foreground">{t.draw}</dt><dd className="font-bold">{fmtDate(g.draw_date, lang)}</dd></div>
          <div className="rounded-xl bg-muted p-2"><dt className="text-muted-foreground">{tt.groups.gift}</dt><dd className="font-bold">{fmtDate(g.gift_date, lang)}</dd></div>
        </dl>
        <p className="text-sm text-muted-foreground">{t.members(g.member_count)}</p>
        {g.drawn ? <p className="font-semibold text-destructive">{t.closed}</p> : <JoinForm code={code} />}
      </CardContent>
    </Card>
  );
}
