import { Gift, Shuffle, Wallet } from "lucide-react";
import { getGroup } from "@/lib/group";
import { fmtDate, fmtMoney } from "@/lib/i18n";
import { getLang, getT } from "@/lib/i18n-server";
import { GroupTabs } from "./tabs";

export default async function GroupLayout({ children, params }: LayoutProps<"/g/[id]">) {
  const { id } = await params;
  const [{ group }, lang, tt] = await Promise.all([getGroup(id), getLang(), getT()]);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold leading-tight">{group.name}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Wallet aria-hidden className="size-4" /><span className="sr-only">{tt.groups.budget}:</span>{fmtMoney(group.budget, lang)}</span>
          {/* Unset dates are left out: a lone icon with a dash reads as nothing. */}
          {group.draw_date && <span className="inline-flex items-center gap-1"><Shuffle aria-hidden className="size-4" /><span className="sr-only">{tt.join.draw}:</span>{fmtDate(group.draw_date, lang)}</span>}
          {group.gift_date && <span className="inline-flex items-center gap-1"><Gift aria-hidden className="size-4" /><span className="sr-only">{tt.groups.gift}:</span>{fmtDate(group.gift_date, lang)}</span>}
        </p>
      </div>
      <GroupTabs id={id} drawn={!!group.drawn_at} />
      {children}
    </div>
  );
}
