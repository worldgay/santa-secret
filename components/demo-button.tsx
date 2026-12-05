"use client";

import { useActionState } from "react";
import { startDemo } from "@/app/actions";
import { FormResult, Submit } from "@/components/form-bits";

export function DemoButton({ label, hint }: { label: string; hint: string }) {
  const [state, action] = useActionState(startDemo, undefined);
  return (
    <form action={action} className="mt-3 space-y-2">
      <Submit variant="secondary" size="lg" className="w-full sm:w-auto">{label}</Submit>
      <p className="text-sm text-muted-foreground">{hint}</p>
      <FormResult state={state} />
    </form>
  );
}
