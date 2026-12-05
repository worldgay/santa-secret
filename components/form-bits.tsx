"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { useT } from "@/components/i18n";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/app/actions";

/**
 * useActionState that remembers what was typed: React resets a form after its action,
 * so on error inputs use `kept(name)` as defaultValue to get the user's text back.
 * Passwords and files are never kept.
 */
export function useKeptAction(action: (s: FormState, fd: FormData) => Promise<FormState>) {
  const [last, setLast] = useState<Record<string, string>>({});
  const [state, formAction] = useActionState(async (s: FormState, fd: FormData) => {
    setLast(Object.fromEntries([...fd].filter((e): e is [string, string] => typeof e[1] === "string" && e[0] !== "password")));
    return action(s, fd);
  }, undefined);
  const kept = (name: string) => (state?.error ? last[name] : undefined);
  return [state, formAction, kept] as const;
}

export function Submit({ children, className, variant, size }: { children: React.ReactNode; className?: string; variant?: "default" | "secondary" | "outline" | "destructive"; size?: "default" | "lg" }) {
  const { pending } = useFormStatus();
  const t = useT();
  return (
    <Button type="submit" size={size} disabled={pending} className={className} variant={variant}>
      {pending ? t.wait : children}
    </Button>
  );
}

/** Inline error + optional success toast for a useActionState form. */
export function FormResult({ state, success }: { state: FormState; success?: string }) {
  useEffect(() => {
    if (state?.ok && success) toast.success(success);
  }, [state, success]);
  if (!state?.error) return null;
  return (
    <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive">
      {state.error}
    </p>
  );
}
