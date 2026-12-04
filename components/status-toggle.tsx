"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { setBought, setReceived } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TEXT = {
  bought: { off: "🛍️ Отметить «подарок куплен»", on: "✅ Подарок куплен", toast: "Отлично! Организатор увидит прогресс" },
  received: { off: "🎁 Отметить «подарок получен»", on: "✅ Подарок получен", toast: "Ура! Санта будет рад 🎉" },
};

export function StatusToggle({ groupId, kind, value }: { groupId: string; kind: "bought" | "received"; value: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(value);
  const [pending, start] = useTransition();
  const t = TEXT[kind];
  return (
    <Button
      size="lg"
      variant={optimistic ? "secondary" : "default"}
      aria-pressed={optimistic}
      disabled={pending}
      className={cn("h-11 w-full text-base", optimistic && "text-pine")}
      onClick={() =>
        start(async () => {
          setOptimistic(!optimistic);
          await (kind === "bought" ? setBought : setReceived)(groupId, !optimistic);
          if (!optimistic) toast.success(t.toast);
        })
      }
    >
      {optimistic ? t.on : t.off}
    </Button>
  );
}
