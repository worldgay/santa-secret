"use client";

import { useActionState } from "react";
import { signIn, signUp } from "@/app/actions";
import { FormResult, Submit } from "@/components/form-bits";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthForm({ register, next }: { register: boolean; next: string }) {
  const [state, action] = useActionState(register ? signUp : signIn, undefined);
  return (
    <Card>
      <CardContent>
        <form action={action} className="space-y-4">
          <input type="hidden" name="next" value={next} />
          {register && (
            <div className="space-y-1.5">
              <Label htmlFor="name">Имя</Label>
              <Input id="name" name="name" required maxLength={60} autoComplete="given-name" placeholder="Как вас называть" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Пароль</Label>
            <Input id="password" name="password" type="password" required minLength={6} autoComplete={register ? "new-password" : "current-password"} />
          </div>
          <FormResult state={state} />
          <Submit className="h-11 w-full text-base">{register ? "Создать аккаунт" : "Войти"}</Submit>
          {register && <p className="text-xs text-muted-foreground">Храним только email, имя и аватар. Аккаунт можно удалить в профиле.</p>}
        </form>
      </CardContent>
    </Card>
  );
}
