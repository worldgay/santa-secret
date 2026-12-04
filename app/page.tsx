import { Gift, ListChecks, MessagesSquare, Send, Shuffle, TreePine } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { IconBadge } from "@/components/icon-badge";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { cn } from "@/lib/utils";

const STEP_ICONS = [TreePine, Send, ListChecks, Shuffle, MessagesSquare, Gift];
const KEY_STEPS = new Set([3, 5]); // the draw and the gift get the accent colour

export default async function Home({ searchParams }: PageProps<"/">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/groups");
  const { deleted } = await searchParams;
  const t = (await getT()).home;

  return (
    <div className="space-y-10">
      {deleted && <p className="rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground">{t.deleted}</p>}
      <section className="rounded-3xl bg-card px-6 py-8 ring-1 ring-border sm:px-10 sm:py-10">
        <IconBadge icon={Gift} size="lg" />
        <h1 className="mt-5 max-w-md text-3xl font-bold leading-tight text-primary sm:text-4xl">{t.title}</h1>
        <p className="mt-3 max-w-md text-base text-muted-foreground">{t.lead}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/login?mode=register" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6 text-base")}>
            {t.start}
          </Link>
          <Link href="/login" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-6 text-base")}>
            {t.haveAccount}
          </Link>
        </div>
      </section>
      <section>
        <h2 className="text-xl font-bold">{t.howTitle}</h2>
        <ol className="mt-4">
          {t.steps.map(([title, text], i) => (
            <li key={title} className="relative flex gap-4 pb-6 last:pb-0">
              {i < t.steps.length - 1 && <span aria-hidden className="absolute bottom-0 left-5 top-11 w-px bg-border" />}
              <IconBadge icon={STEP_ICONS[i]} tone={KEY_STEPS.has(i) ? "primary" : "pine"} />
              <div className="pt-1">
                <p className="font-bold"><span className="tabular-nums text-muted-foreground">{i + 1}.</span> {title}</p>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
