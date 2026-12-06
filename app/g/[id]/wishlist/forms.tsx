"use client";

import { Plus, Tag } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { addWish, previewLink, saveDontGift } from "@/app/actions";
import { FormResult, Submit, useKeptAction } from "@/components/form-bits";
import { useT } from "@/components/i18n";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { LinkPreview } from "@/lib/link-preview";

export function WishForm({ groupId }: { groupId: string }) {
  const [state, action, kept] = useKeptAction(addWish.bind(null, groupId));
  const ref = useRef<HTMLFormElement>(null);
  const [title, setTitle] = useState("");
  const [preview, setPreview] = useState<LinkPreview>({});
  const [price, setPrice] = useState("");
  const [loading, start] = useTransition();
  const autoTitle = useRef("");
  const autoPrice = useRef("");
  const t = useT().wish;
  useEffect(() => {
    if (!state?.ok) return;
    ref.current?.reset();
    setTitle(""); // eslint-disable-line react-hooks/set-state-in-effect -- reset after successful submit
    setPreview({});
    setPrice("");
  }, [state]);

  const pull = (url: string) => {
    if (!/^https?:\/\/\S+\.\S+/.test(url)) return;
    start(async () => {
      const p = await previewLink(url);
      setPreview(p);
      setTitle((t) => (!t || t === autoTitle.current ? p.title ?? "" : t));
      // a new link replaces what the previous link filled in, never what the user typed
      setPrice((v) => (!v || v === autoPrice.current ? p.price ?? "" : v));
      autoPrice.current = p.price ?? "";
      autoTitle.current = p.title ?? "";
    });
  };

  return (
    <form ref={ref} action={action} className="space-y-3 pt-2">
      <div className="space-y-1.5">
        <Label htmlFor="title">{t.what}</Label>
        <Input id="title" name="title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.whatPh} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="url">{t.url}</Label>
        <Input id="url" name="url" type="url" maxLength={1000} defaultValue={kept("url")} placeholder={t.urlPh} onBlur={(e) => pull(e.target.value)} />
        {loading && <p className="text-xs text-muted-foreground">{t.loading}</p>}
        {preview.image && (
          <div className="flex items-center gap-3 rounded-lg bg-muted p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.image} alt="" className="size-14 rounded-md object-cover" />
            {preview.title && <p className="line-clamp-2 text-sm">{preview.title}</p>}
          </div>
        )}
        <input type="hidden" name="image_url" value={preview.image ?? ""} />
      </div>
      {/* Some shops (Ozon, Wildberries) block servers behind an anti-bot check: then the price is typed in. */}
      <div className="space-y-1.5">
        <Label htmlFor="price" className="flex items-center gap-1"><Tag aria-hidden className="size-3.5" />{t.price}</Label>
        <Input id="price" name="price" maxLength={40} value={price} onChange={(e) => setPrice(e.target.value)} placeholder={t.pricePh} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="comment">{t.comment}</Label>
        <Input id="comment" name="comment" maxLength={1000} defaultValue={kept("comment")} placeholder={t.commentPh} />
      </div>
      <FormResult state={state} success={t.added} />
      <Submit className="w-full">
        <Plus aria-hidden data-icon="inline-start" />
        {t.add}
      </Submit>
    </form>
  );
}

export function DontGiftForm({ groupId, value }: { groupId: string; value: string }) {
  const [state, action, kept] = useKeptAction(saveDontGift.bind(null, groupId));
  const tt = useT();
  return (
    <form action={action} className="space-y-3">
      <Textarea name="dont_gift" defaultValue={kept("dont_gift") ?? value} maxLength={500} rows={3} aria-label={tt.wish.dontAria} placeholder={tt.wish.dontPh} />
      <FormResult state={state} success={tt.saved} />
      <Submit variant="secondary" className="w-full sm:w-auto">{tt.save}</Submit>
    </form>
  );
}
