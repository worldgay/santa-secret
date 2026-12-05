import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { cn } from "@/lib/utils";

const KEY_STEPS = new Set([3, 5]); // the draw and the gift: filled wine-red nodes

export default async function Home({ searchParams }: PageProps<"/">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/groups");
  const { deleted } = await searchParams;
  const t = (await getT()).home;

  return (
    <div className="space-y-12 pt-4">
      {deleted && <p className="rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground">{t.deleted}</p>}
      <section>
        <h1 className="max-w-md text-4xl font-bold leading-tight text-primary sm:text-5xl">{t.title}</h1>
        <p className="mt-4 max-w-md text-base text-muted-foreground">{t.lead}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/login?mode=register" className={buttonVariants({ size: "lg" })}>
            {t.start}
          </Link>
          <Link href="/login" className={buttonVariants({ size: "lg", variant: "outline" })}>
            {t.haveAccount}
          </Link>
        </div>
      </section>
      <section className="rounded-3xl bg-card p-6 ring-1 ring-border sm:p-8">
        <h2 className="text-xl font-bold">{t.howTitle}</h2>
        <ol className="mt-5">
          {t.steps.map(([title, text], i) => (
            <li key={title} className="relative flex gap-4 pb-6 last:pb-0">
              {i < t.steps.length - 1 && <span aria-hidden className="absolute bottom-0 left-4 top-9 w-px bg-border" />}
              <span
                aria-hidden
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums",
                  KEY_STEPS.has(i) ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
                )}
              >
                {i + 1}
              </span>
              <div className="pt-1">
                <p className="font-bold">{title}</p>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
