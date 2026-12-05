import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: `${t.help.title} · ${t.appName}` };
}

/** FAQ: one surface, questions as native disclosures (keyboard and screen readers work without JS). */
export default async function HelpPage() {
  const t = (await getT()).help;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t.title}</h1>
      <div className="divide-y rounded-xl bg-card px-4">
        {t.items.map(([q, a]) => (
          <details key={q} className="group py-1">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 font-semibold [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <p className="pb-3 text-muted-foreground">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
