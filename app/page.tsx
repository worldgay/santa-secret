import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n-server";
import { cn } from "@/lib/utils";

export default async function Home({ searchParams }: PageProps<"/">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect("/groups");
  const { deleted } = await searchParams;
  const t = (await getT()).home;

  return (
    <div className="space-y-8">
      {deleted && <p className="rounded-lg bg-secondary px-4 py-3 text-sm text-secondary-foreground">{t.deleted}</p>}
      <section className="rounded-3xl bg-gradient-to-br from-primary to-[oklch(0.42_0.17_22)] px-6 py-10 text-center text-primary-foreground shadow-xl">
        <div className="text-6xl" aria-hidden>🎁</div>
        <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">{t.title}</h1>
        <p className="mx-auto mt-3 max-w-md text-primary-foreground/90">
          {t.lead}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/login?mode=register" className={cn(buttonVariants({ size: "lg" }), "h-11 bg-white px-6 text-base text-primary hover:bg-white/90")}>
            {t.start}
          </Link>
          <Link href="/login" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 border-white/60 bg-transparent px-6 text-base text-white hover:bg-white/10 hover:text-white")}>
            {t.haveAccount}
          </Link>
        </div>
      </section>
      <ol className="grid gap-3 sm:grid-cols-2">
        {t.steps.map(([icon, title, text], i) => (
          <li key={title} className="flex gap-3 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border">
            <span className="text-2xl" aria-hidden>{icon}</span>
            <div>
              <p className="font-bold">{i + 1}. {title}</p>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
