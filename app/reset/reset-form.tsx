"use client";

import { updatePassword } from "@/app/actions";
import { FormResult, Submit, useKeptAction } from "@/components/form-bits";
import { useT } from "@/components/i18n";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ResetForm() {
  const [state, action] = useKeptAction(updatePassword);
  const t = useT().auth;
  return (
    <Card>
      <CardContent>
        <form action={action} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="password">{t.newPassword}</Label>
            <Input id="password" name="password" type="password" required minLength={6} autoComplete="new-password" />
          </div>
          <FormResult state={state} />
          <Submit size="lg" className="w-full">{t.savePassword}</Submit>
        </form>
      </CardContent>
    </Card>
  );
}
