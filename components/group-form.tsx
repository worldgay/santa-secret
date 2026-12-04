"use client";

import { useActionState } from "react";
import { createGroup, updateGroup } from "@/app/actions";
import { FormResult, Submit } from "@/components/form-bits";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Group = { id: string; name: string; budget: number | null; draw_date: string | null; gift_date: string | null };

/** Create a group, or edit one when `group` is passed. */
export function GroupForm({ group }: { group?: Group }) {
  const [state, action] = useActionState(group ? updateGroup.bind(null, group.id) : createGroup, undefined);
  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Название</Label>
        <Input id="name" name="name" required maxLength={80} defaultValue={group?.name} placeholder="Офис 2027, Семья, Друзья…" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="budget">Бюджет подарка, ₸</Label>
        <Input id="budget" name="budget" type="number" min={0} step={100} inputMode="numeric" defaultValue={group?.budget ?? ""} placeholder="5000" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="draw_date">Дата жеребьёвки</Label>
          <Input id="draw_date" name="draw_date" type="date" defaultValue={group?.draw_date ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="gift_date">Дата вручения</Label>
          <Input id="gift_date" name="gift_date" type="date" defaultValue={group?.gift_date ?? ""} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">В дату жеребьёвки она пройдёт автоматически. Организатор может запустить её и раньше.</p>
      <FormResult state={state} success="Сохранено" />
      <Submit className="h-11 w-full text-base">{group ? "Сохранить" : "Создать группу"}</Submit>
    </form>
  );
}
