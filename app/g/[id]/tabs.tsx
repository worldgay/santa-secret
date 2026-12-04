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
    <nav className="sticky top-[57px] z-10 -mx-4 bg-background/90 px-4 py-2 backdrop-blur" aria-label={t.aria}>
      <ul className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((t) => {
          const active = path === t.href;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-0.5 whitespace-nowrap rounded-2xl px-1 py-1.5 text-xs font-bold ring-1 ring-border transition sm:flex-row sm:justify-center sm:gap-1.5 sm:text-sm",
                  active ? "bg-primary text-primary-foreground ring-primary" : "bg-card hover:bg-muted",
                )}
              >
                <t.icon aria-hidden className="size-4" strokeWidth={2} />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
