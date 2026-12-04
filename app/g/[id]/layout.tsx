import { getGroup } from "@/lib/group";
import { fmtDate, fmtMoney } from "@/lib/utils";
import { GroupTabs } from "./tabs";

export default async function GroupLayout({ children, params }: LayoutProps<"/g/[id]">) {
  const { id } = await params;
  const { group } = await getGroup(id);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold leading-tight">{group.name}</h1>
        <p className="text-sm text-muted-foreground">
          💰 {fmtMoney(group.budget)} · 🎲 {fmtDate(group.draw_date)} · 🎁 {fmtDate(group.gift_date)}
        </p>
      </div>
      <GroupTabs id={id} drawn={!!group.drawn_at} />
      {children}
    </div>
  );
}
