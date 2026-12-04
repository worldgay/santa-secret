"use client";

import { useActionState } from "react";
import { joinGroup } from "@/app/actions";
import { FormResult, Submit } from "@/components/form-bits";
import { useT } from "@/components/i18n";
import { Input } from "@/components/ui/input";

export function JoinForm({ code }: { code?: string }) {
  const [state, action] = useActionState(joinGroup, undefined);
  const t = useT().groups;
  return (
    <form action={action} className="space-y-2">
      {code ? (
        <input type="hidden" name="code" value={code} />
      ) : (
        <Input name="code" required placeholder={t.codePh} aria-label={t.codeAria} className="h-10 uppercase" />
      )}
      <FormResult state={state} />
      <Submit className="h-10 w-full">{t.join}</Submit>
    </form>
  );
}
