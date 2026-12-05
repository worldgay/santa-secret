import { Gift, MessageCircle, Shuffle, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { Countdown } from "@/components/countdown";
import { DemoButton } from "@/components/demo-button";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { cn } from "@/lib/utils";

const STEP_ICONS = [Users, Shuffle, MessageCircle];
const NEW_YEAR = "2027-01-01T00:00:00+05:00"; // Almaty midnight

export default async function Home({ searchParams }: PageProps<"/">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/groups");
  const { deleted } = await searchParams;
  const tt = await getT();
  const t = tt.home;

  return (
    <div className="space-y-10 pt-2">
      {deleted && <p className="rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground">{t.deleted}</p>}
      <section>
        <div className="mb-4 inline-flex rounded-full bg-secondary/60 px-4 py-1">
          <Countdown target={NEW_YEAR} label={t.untilNY} units={tt.group.units} />
        </div>
        <h1 className="max-w-md text-4xl font-bold leading-tight sm:text-5xl">{t.title}</h1>
        <p className="mt-3 max-w-md text-base text-muted-foreground">{t.lead}</p>
        <Link href="/login?mode=register" className={cn(buttonVariants({ size: "lg" }), "mt-6 w-full sm:w-auto")}>
          {t.start}
        </Link>
        <DemoButton label={t.tryDemo} hint={t.tryDemoHint} />
      </section>

      {/* Example of what the giver sees after the draw, captioned so guests don't read it as their own pair. */}
      <figure className="relative overflow-hidden rounded-3xl bg-secondary/40 px-6 pb-6 pt-10">
        <div className="snow" aria-hidden />
        <div aria-hidden className="relative mx-auto max-w-xs rounded-3xl bg-card p-2 shadow-lg">
          <span className="absolute -top-5 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full bg-primary text-primary-foreground ring-4 ring-card">
            <Gift className="size-5" strokeWidth={2} />
          </span>
          <div className="space-y-3 rounded-[1.25rem] border border-dashed border-primary/30 px-4 pb-4 pt-8 text-center">
            <p className="text-sm text-muted-foreground">{t.demoLabel}</p>
            <div className="flex items-center justify-center gap-2">
              <Avatar name={t.demoName} size={36} />
              <p className="font-heading text-2xl font-bold">{t.demoName}</p>
            </div>
            <ul className="flex flex-wrap justify-center gap-1.5 text-sm">
              {t.demoWishes.map((w) => (
                <li key={w} className="rounded-full bg-muted px-3 py-1">{w}</li>
              ))}
            </ul>
          </div>
        </div>
        <figcaption className="relative mt-5 text-center text-sm text-muted-foreground">{t.demoCaption}</figcaption>
      </figure>

      <section>
        <h2 className="text-xl font-bold">{t.howTitle}</h2>
        <ol className="mt-4 space-y-4">
          {t.steps.map(([title, text], i) => {
            const Icon = STEP_ICONS[i];
            return (
              <li key={title} className="flex gap-4">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
                  <Icon className="size-5" />
                </span>
                <div>
                  <p className="font-bold">{title}</p>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
