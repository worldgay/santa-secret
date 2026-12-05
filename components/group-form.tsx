"use client";

import { createGroup, updateGroup } from "@/app/actions";
import { FormResult, Submit, useKeptAction } from "@/components/form-bits";
import { useT } from "@/components/i18n";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Group = { id: string; name: string; budget: number | null; draw_date: string | null; gift_date: string | null };

/** Create a group, or edit one when `group` is passed. */
export function GroupForm({ group }: { group?: Group }) {
  const [state, action, kept] = useKeptAction(group ? updateGroup.bind(null, group.id) : createGroup);
  const tt = useT();
  const t = tt.groupForm;
  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">{t.name}</Label>
        <Input id="name" name="name" required maxLength={80} defaultValue={kept("name") ?? group?.name} placeholder={t.namePh} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="budget">{t.budget}</Label>
        <Input id="budget" name="budget" type="number" min={0} step={100} inputMode="numeric" defaultValue={kept("budget") ?? group?.budget ?? ""} placeholder="5000" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="draw_date">{t.drawDate}</Label>
          <Input id="draw_date" name="draw_date" type="date" defaultValue={kept("draw_date") ?? group?.draw_date ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="gift_date">{t.giftDate}</Label>
          <Input id="gift_date" name="gift_date" type="date" defaultValue={kept("gift_date") ?? group?.gift_date ?? ""} />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{t.hint}</p>
      <FormResult state={state} success={tt.saved} />
      {/* Editing lives in collapsed settings under the draw card, so it stays secondary there. */}
      {group ? (
        <Submit variant="secondary" className="w-full sm:w-auto">{tt.save}</Submit>
      ) : (
        <Submit size="lg" className="w-full">{t.create}</Submit>
      )}
    </form>
  );
}
