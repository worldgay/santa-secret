import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const tones = { primary: "bg-primary/10 text-primary", pine: "bg-secondary text-secondary-foreground" };
const sizes = { md: "size-10 [&_svg]:size-5", lg: "size-16 [&_svg]:size-8" };

/** Round tinted badge holding one lucide icon (the app's single icon style). */
export function IconBadge({ icon: Icon, tone = "primary", size = "md", className }: {
  icon: LucideIcon; tone?: keyof typeof tones; size?: keyof typeof sizes; className?: string;
}) {
  return (
    <span aria-hidden className={cn("inline-grid shrink-0 place-items-center rounded-full", tones[tone], sizes[size], className)}>
      <Icon strokeWidth={1.75} />
    </span>
  );
}
