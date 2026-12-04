import type { LucideIcon } from "lucide-react";
import { IconBadge } from "@/components/icon-badge";

export function EmptyNote({ icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <div className="rounded-2xl bg-card p-6 text-center ring-1 ring-border">
      <IconBadge icon={icon} size="lg" />
      <p className="mt-3 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
