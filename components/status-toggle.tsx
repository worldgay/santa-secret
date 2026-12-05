"use client";

import { CircleCheck, CircleDashed } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { setBought, setReceived } from "@/app/actions";
import { useT } from "@/components/i18n";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function StatusToggle({ groupId, kind, value }: { groupId: string; kind: "bought" | "received"; value: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(value);
  const [pending, start] = useTransition();
  const t = useT().status[kind];
  return (
    <Button
      size="lg"
      variant={optimistic ? "secondary" : "default"}
      aria-pressed={optimistic}
      disabled={pending}
      className={cn("w-full", optimistic && "text-pine")}
      onClick={() =>
        start(async () => {
          setOptimistic(!optimistic);
          await (kind === "bought" ? setBought : setReceived)(groupId, !optimistic);
          if (!optimistic) toast.success(t.toast);
        })
      }
    >
      {optimistic ? <CircleCheck aria-hidden /> : <CircleDashed aria-hidden />}
      {optimistic ? t.on : t.off}
    </Button>
  );
}
