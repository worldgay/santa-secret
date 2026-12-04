"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { addWish, previewLink, saveDontGift } from "@/app/actions";
import { FormResult, Submit } from "@/components/form-bits";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { LinkPreview } from "@/lib/link-preview";

export function WishForm({ groupId }: { groupId: string }) {
  const [state, action] = useActionState(addWish.bind(null, groupId), undefined);
  const ref = useRef<HTMLFormElement>(null);
  const [title, setTitle] = useState("");
  const [preview, setPreview] = useState<LinkPreview>({});
  const [loading, start] = useTransition();
  const autoTitle = useRef("");
  useEffect(() => {
    if (!state?.ok) return;
    ref.current?.reset();
    setTitle(""); // eslint-disable-line react-hooks/set-state-in-effect -- reset after successful submit
    setPreview({});
  }, [state]);

  const pull = (url: string) => {
    if (!/^https?:\/\/\S+\.\S+/.test(url)) return;
    start(async () => {
      const p = await previewLink(url);
      setPreview(p);
      if (p.title) setTitle((t) => (!t || t === autoTitle.current ? p.title! : t));
      autoTitle.current = p.title ?? "";
    });
  };

  return (
    <form ref={ref} action={action} className="space-y-3 rounded-xl border border-dashed p-3">
      <div className="space-y-1.5">
        <Label htmlFor="url">Ссылка на товар</Label>
        <Input id="url" name="url" type="url" maxLength={1000} placeholder="https://… — название и фото подтянутся сами" onBlur={(e) => pull(e.target.value)} />
        {loading && <p className="text-xs text-muted-foreground">Смотрим, что по ссылке…</p>}
        {(preview.image || preview.price) && (
          <div className="flex items-center gap-3 rounded-lg bg-muted p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview.image && <img src={preview.image} alt="" className="size-14 rounded-md object-cover" />}
            {preview.price && <p className="text-sm font-bold">💰 {preview.price}</p>}
          </div>
        )}
        <input type="hidden" name="image_url" value={preview.image ?? ""} />
        <input type="hidden" name="price" value={preview.price ?? ""} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="title">Что хочу</Label>
        <Input id="title" name="title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Тёплые носки с оленями" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="comment">Комментарий</Label>
        <Input id="comment" name="comment" maxLength={1000} placeholder="Размер 39, лучше красные" />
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
