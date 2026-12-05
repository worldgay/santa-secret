"use client";

import { CloudOff } from "lucide-react";
import { useEffect } from "react";
import { useT } from "@/components/i18n";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="rounded-xl bg-card p-6 text-center ring-1 ring-foreground/10">
      <CloudOff aria-hidden className="mx-auto size-6 text-muted-foreground" strokeWidth={1.75} />
      <p className="mt-3 font-heading text-lg font-semibold">{t.genericError}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t.errorHint}</p>
      <Button className="mt-5 w-full sm:w-auto" onClick={() => retry()}>{t.retry}</Button>
    </div>
  );
}
