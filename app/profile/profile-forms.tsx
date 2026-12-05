"use client";

import { Camera } from "lucide-react";
import { useState } from "react";
import { deleteAccount, updateProfile } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { FormResult, Submit, useKeptAction } from "@/components/form-bits";
import { useT } from "@/components/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfileForm({ name, avatarUrl, email }: { name: string; avatarUrl: string | null; email: string }) {
  const [state, action, kept] = useKeptAction(updateProfile);
  const [preview, setPreview] = useState<string | null>(null);
  const t = useT();
  return (
    <form action={action} className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar name={name} url={preview ?? avatarUrl} size={72} />
        <div className="space-y-1">
          <label htmlFor="avatar" className="inline-flex h-11 cursor-pointer items-center rounded-lg bg-secondary px-4 text-sm font-medium text-secondary-foreground focus-within:ring-3 focus-within:ring-ring/50">
            <Camera aria-hidden className="mr-1.5 size-4" />{preview ? t.profile.photoChange : t.profile.photoUpload}
            <input
              id="avatar"
              name="avatar"
              type="file"
              className="sr-only"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setPreview(f ? URL.createObjectURL(f) : null);
              }}
            />
          </label>
          <p className="text-xs text-muted-foreground">{t.profile.photoHint}</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="name">{t.auth.name}</Label>
        <Input id="name" name="name" defaultValue={kept("name") ?? name} required maxLength={60} />
      </div>
      <p className="text-sm text-muted-foreground">Email: {email}</p>
      <FormResult state={state} success={t.profile.saved} />
      <Submit className="w-full sm:w-auto">{t.save}</Submit>
    </form>
  );
}

export function DeleteAccount() {
  const [confirm, setConfirm] = useState(false);
  const t = useT();
  if (!confirm)
    return (
      <Button variant="destructive" onClick={() => setConfirm(true)}>
        {t.profile.deleteAccount}
      </Button>
    );
  return (
    <form action={deleteAccount} className="w-full space-y-3 rounded-xl bg-destructive/10 p-4">
      <p className="text-sm font-medium text-destructive">
        {t.profile.deleteWarn}
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => setConfirm(false)}>{t.cancel}</Button>
        <Submit variant="destructive" className="flex-1 sm:flex-none">{t.profile.deleteConfirm}</Submit>
      </div>
    </form>
  );
}
