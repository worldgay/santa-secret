"use client";

import { useActionState } from "react";
import { joinGroup } from "@/app/actions";
import { FormResult, Submit } from "@/components/form-bits";
import { Input } from "@/components/ui/input";

export function JoinForm({ code }: { code?: string }) {
  const [state, action] = useActionState(joinGroup, undefined);
  return (
    <form action={action} className="space-y-2">
      {code ? (
        <input type="hidden" name="code" value={code} />
      ) : (
        <Input name="code" required placeholder="Например, 7F3A9C21" aria-label="Код приглашения" className="h-10 uppercase" />
      )}
      <FormResult state={state} />
      <Submit className="h-10 w-full">Вступить в группу</Submit>
    </form>
  );
}
