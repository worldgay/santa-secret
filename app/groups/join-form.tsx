"use client";

import { joinGroup } from "@/app/actions";
import { FormResult, Submit, useKeptAction } from "@/components/form-bits";
import { useT } from "@/components/i18n";
import { Input } from "@/components/ui/input";

export function JoinForm({ code }: { code?: string }) {
  const [state, action, kept] = useKeptAction(joinGroup);
  const t = useT().groups;
  return (
    <form action={action} className="space-y-2">
      {code ? (
        <input type="hidden" name="code" value={code} />
      ) : (
        <Input name="code" required defaultValue={kept("code")} placeholder={t.codePh} aria-label={t.codeAria} className="uppercase placeholder:normal-case" />
      )}
      <FormResult state={state} />
      {/* With a code from the invite link joining is the only action; on /groups it sits under "New group". */}
      <Submit size={code ? "lg" : "default"} variant={code ? "default" : "secondary"} className="w-full">{t.join}</Submit>
    </form>
  );
}
