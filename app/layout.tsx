import type { Metadata, Viewport } from "next";
import { Gift } from "lucide-react";
import { Lora, Nunito } from "next/font/google";
import Link from "next/link";
import { setLang } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { I18nProvider } from "@/components/i18n";
import { Toaster } from "@/components/ui/sonner";
import { LANG_NAMES, LANGS } from "@/lib/i18n";
import { getLang, getT } from "@/lib/i18n-server";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import "./globals.css";

// cyrillic-ext carries the Kazakh letters (ә, ғ, қ, ң, ө, ұ, ү, һ, і).
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "cyrillic", "cyrillic-ext"] });
const lora = Lora({ variable: "--font-lora", subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["600", "700"] });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.metaTitle, description: t.metaDesc };
}

export const viewport: Viewport = { themeColor: "#fcfaf6", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const [{ data }, lang] = await Promise.all([supabase.auth.getClaims(), getLang()]);
  const t = await getT();
  const uid = data?.claims?.sub;
  const profile = uid
    ? (await supabase.from("profiles").select("name, avatar_url").eq("id", uid).single()).data
    : null;

  return (
    <html lang={lang} className={`${nunito.variable} ${lora.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <I18nProvider lang={lang}>
          <div className="snow" aria-hidden />
          <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
              <Link href={uid ? "/groups" : "/"} className="flex items-center gap-2 font-heading text-lg font-bold tracking-tight text-primary">
                <span aria-hidden className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground"><Gift className="size-4" strokeWidth={2} /></span>
                {t.appName}
              </Link>
              {profile ? (
                <Link href="/profile" className="flex items-center gap-2 text-sm font-semibold" aria-label={t.profileAria}>
                  <span className="hidden sm:inline">{profile.name}</span>
                  <Avatar name={profile.name} url={profile.avatar_url} size={34} />
                </Link>
              ) : (
                <Link href="/login" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">{t.login}</Link>
              )}
            </div>
          </header>
          <main className="relative z-10 mx-auto w-full max-w-2xl flex-1 px-4 py-6">{children}</main>
          <footer className="relative z-10 space-y-2 py-6 text-center text-xs text-muted-foreground">
            <form action={setLang} className="flex justify-center gap-1" aria-label={t.language}>
              {LANGS.map((l) => (
                <button
                  key={l}
                  name="lang"
                  value={l}
                  aria-pressed={l === lang}
                  className={cn("rounded-full px-3 py-1 font-bold ring-1 ring-border", l === lang ? "bg-primary text-primary-foreground ring-primary" : "bg-card hover:bg-muted")}
                >
                  {LANG_NAMES[l]}
                </button>
              ))}
            </form>
            <p>{t.footer}</p>
          </footer>
          <Toaster position="top-center" richColors />
        </I18nProvider>
      </body>
    </html>
  );
}
