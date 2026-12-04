"use client";

import { useEffect } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { useT } from "@/components/i18n";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/app/actions";

export function Submit({ children, className, variant }: { children: React.ReactNode; className?: string; variant?: "default" | "secondary" | "outline" | "destructive" }) {
  const { pending } = useFormStatus();
  const t = useT();
  return (
    <Button type="submit" size="lg" disabled={pending} className={className} variant={variant}>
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
    <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
      {state.error}
    </p>
  );
}
