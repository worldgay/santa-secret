import type { LucideIcon } from "lucide-react";

export function EmptyNote({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <div className="rounded-2xl bg-card p-6 text-center ring-1 ring-border">
      <Icon aria-hidden className="mx-auto size-6 text-muted-foreground" strokeWidth={1.75} />
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
