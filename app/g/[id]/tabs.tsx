"use client";

import { Gift, ListChecks, TreePine, VenetianMask } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/components/i18n";
import { cn } from "@/lib/utils";

export function GroupTabs({ id, drawn }: { id: string; drawn: boolean }) {
  const path = usePathname();
  const t = useT().tabs;
  const tabs = [
    { href: `/g/${id}`, label: t.group, icon: TreePine },
    { href: `/g/${id}/wishlist`, label: t.wishlist, icon: ListChecks },
    ...(drawn
      ? [
          { href: `/g/${id}/recipient`, label: t.iGive, icon: Gift },
          { href: `/g/${id}/santa`, label: t.mySanta, icon: VenetianMask },
        ]
      : []),
  ];
  return (
    // Phones: bottom tab bar within thumb reach. sm+: sticky pill row under the header.
    <nav
      data-bottom-tabs
      aria-label={t.aria}
      className="fixed inset-x-0 bottom-0 z-20 max-sm:mb-0 border-t border-border bg-card/95 px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] backdrop-blur sm:sticky sm:top-[57px] sm:bottom-auto sm:z-10 sm:-mx-4 sm:border-0 sm:bg-background/90 sm:px-4 sm:py-2"
    >
      <ul className="grid gap-1 sm:gap-1.5" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((t) => {
          const active = path === t.href;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex flex-col items-center gap-1 whitespace-nowrap py-0.5 text-xs font-semibold transition-colors",
                  "sm:flex-row sm:justify-center sm:gap-1.5 sm:rounded-2xl sm:px-1 sm:py-1.5 sm:text-sm sm:font-bold sm:ring-1",
                  active
                    ? "text-primary sm:bg-primary sm:text-primary-foreground sm:ring-primary"
                    : "text-muted-foreground sm:bg-card sm:text-foreground sm:ring-border sm:hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "grid h-7 w-14 place-items-center rounded-full transition-colors sm:h-auto sm:w-auto sm:bg-transparent",
                    active ? "bg-primary/10" : "group-active:bg-muted",
                  )}
                >
                  <t.icon aria-hidden className="size-5 sm:size-4" strokeWidth={2} />
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
