"use client";

import { useActionState, useState } from "react";
import { deleteAccount, updateProfile } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { FormResult, Submit } from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfileForm({ name, avatarUrl, email }: { name: string; avatarUrl: string | null; email: string }) {
  const [state, action] = useActionState(updateProfile, undefined);
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <form action={action} className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar name={name} url={preview ?? avatarUrl} size={72} />
        <div className="space-y-1">
          <label htmlFor="avatar" className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-secondary px-3 text-sm font-semibold text-secondary-foreground focus-within:ring-3 focus-within:ring-ring/50">
            📷 {preview ? "Выбрать другое фото" : "Загрузить фото"}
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
          <p className="text-xs text-muted-foreground">PNG, JPG, WEBP или GIF до 2 МБ</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="name">Имя</Label>
        <Input id="name" name="name" defaultValue={name} required maxLength={60} />
      </div>
      <p className="text-sm text-muted-foreground">Email: {email}</p>
      <FormResult state={state} success="Профиль сохранён" />
      <Submit>Сохранить</Submit>
    </form>
  );
}

export function DeleteAccount() {
  const [confirm, setConfirm] = useState(false);
  if (!confirm)
    return (
      <Button variant="destructive" size="lg" onClick={() => setConfirm(true)}>
        Удалить аккаунт
      </Button>
    );
  return (
    <form action={deleteAccount} className="w-full space-y-3 rounded-xl bg-destructive/10 p-4">
      <p className="text-sm font-medium text-destructive">
        Удалим профиль, вишлисты, сообщения и группы, где вы организатор. Это нельзя отменить.
      </p>
      <div className="flex gap-2">
        <Submit variant="destructive">Да, удалить навсегда</Submit>
        <Button type="button" variant="outline" size="lg" onClick={() => setConfirm(false)}>Отмена</Button>
      </div>
    </form>
  );
}
