"use client";

import { useActionState, useEffect, useRef } from "react";
import { addWish, saveDontGift } from "@/app/actions";
import { FormResult, Submit } from "@/components/form-bits";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function WishForm({ groupId }: { groupId: string }) {
  const [state, action] = useActionState(addWish.bind(null, groupId), undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-3 rounded-xl border border-dashed p-3">
      <div className="space-y-1.5">
        <Label htmlFor="title">Что хочу</Label>
        <Input id="title" name="title" required maxLength={200} placeholder="Тёплые носки с оленями" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="comment">Комментарий</Label>
        <Input id="comment" name="comment" maxLength={1000} placeholder="Размер 39, лучше красные" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="url">Ссылка</Label>
        <Input id="url" name="url" type="url" maxLength={1000} placeholder="https://…" />
      </div>
      <FormResult state={state} success="Добавлено в вишлист" />
      <Submit className="w-full">+ Добавить</Submit>
    </form>
  );
}

export function DontGiftForm({ groupId, value }: { groupId: string; value: string }) {
  const [state, action] = useActionState(saveDontGift.bind(null, groupId), undefined);
  return (
    <form action={action} className="space-y-3">
      <Textarea name="dont_gift" defaultValue={value} maxLength={500} rows={3} aria-label="Что не дарить" placeholder="Не дарите сладкое и свечи 🙏" />
      <FormResult state={state} success="Сохранено" />
      <Submit variant="secondary">Сохранить</Submit>
    </form>
  );
}
