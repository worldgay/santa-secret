import { getGroup } from "@/lib/group";
import { fmtDate, fmtMoney } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { GroupTabs } from "./tabs";

export default async function GroupLayout({ children, params }: LayoutProps<"/g/[id]">) {
  const { id } = await params;
  const [{ group }, lang] = await Promise.all([getGroup(id), getLang()]);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold leading-tight">{group.name}</h1>
        <p className="text-sm text-muted-foreground">
          💰 {fmtMoney(group.budget, lang)} · 🎲 {fmtDate(group.draw_date, lang)} · 🎁 {fmtDate(group.gift_date, lang)}
        </p>
      </div>
      <GroupTabs id={id} drawn={!!group.drawn_at} />
      {children}
    </div>
  );
}
