"use client";

import { Camera, Heart } from "lucide-react";
import { useState } from "react";
import { sendThanks } from "@/app/actions";
import { FormResult, Submit, useKeptAction } from "@/components/form-bits";
import { useT } from "@/components/i18n";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** Polaroid with the gift photo and the receiver's words. */
export function ThanksCard({ text, photo, className }: { text: string | null; photo: string | null; className?: string }) {
  return (
    <figure className={cn("mx-auto w-full max-w-64 rotate-[-2deg] rounded-sm bg-white p-2.5 pb-3 text-neutral-900 shadow-xl", className)}>
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="aspect-square w-full rounded-[2px] object-cover" />
      )}
      {text && (
        <figcaption className={cn("flex items-start gap-1.5 px-1 text-left text-sm font-medium", photo && "pt-2.5")}>
          <Heart aria-hidden className="mt-0.5 size-4 shrink-0 fill-wax text-wax" />
          <span className="whitespace-pre-wrap break-words">{text}</span>
        </figcaption>
      )}
    </figure>
  );
}

/** Receiver's form: a few words and a photo of the gift; drop a file on the frame or pick one. */
export function ThanksForm({ groupId }: { groupId: string }) {
  const [state, action, kept] = useKeptAction(sendThanks.bind(null, groupId));
  const tt = useT();
  const t = tt.thanks;
  const [preview, setPreview] = useState<string | null>(null);
  const [over, setOver] = useState(false);

  const show = (f?: File | null) => setPreview(f ? URL.createObjectURL(f) : null);

  return (
    <form action={action} className="space-y-3">
      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const input = e.currentTarget.querySelector("input");
          if (input && e.dataTransfer.files.length) { input.files = e.dataTransfer.files; show(e.dataTransfer.files[0]); }
        }}
        className={cn(
          "relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed border-input bg-muted text-sm text-muted-foreground transition-colors",
          over && "border-primary bg-primary/10",
        )}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <>
            <Camera aria-hidden className="size-7" />
            {t.photo}
          </>
        )}
        <input type="file" name="photo" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => show(e.target.files?.[0])} />
      </label>
      <Textarea name="thanks" maxLength={300} rows={2} placeholder={t.textPh} defaultValue={kept("thanks")} />
      <FormResult state={state} success={t.sent} />
      <Submit size="lg" className="w-full">
        <Heart aria-hidden />
        {t.send}
      </Submit>
    </form>
  );
}
