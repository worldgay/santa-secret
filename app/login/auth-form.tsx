"use client";

import { signIn, signUp } from "@/app/actions";
import { FormResult, Submit, useKeptAction } from "@/components/form-bits";
import { useT } from "@/components/i18n";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthForm({ register, next }: { register: boolean; next: string }) {
  const [state, action, kept] = useKeptAction(register ? signUp : signIn);
  const tt = useT();
  const t = tt.auth;
  return (
    <Card>
      <CardContent>
        <form action={action} className="space-y-4">
          <input type="hidden" name="next" value={next} />
          {register && (
            <div className="space-y-1.5">
              <Label htmlFor="name">{t.name}</Label>
              <Input id="name" name="name" required maxLength={60} defaultValue={kept("name")} autoComplete="given-name" placeholder={t.namePh} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required defaultValue={kept("email")} autoComplete="email" placeholder="you@example.com" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">{t.password}</Label>
            <Input id="password" name="password" type="password" required minLength={6} autoComplete={register ? "new-password" : "current-password"} />
          </div>
          <FormResult state={state} />
          <Submit size="lg" className="w-full">{register ? t.create : tt.login}</Submit>
          {register && <p className="text-xs text-muted-foreground">{t.privacy}</p>}
        </form>
      </CardContent>
    </Card>
  );
}
