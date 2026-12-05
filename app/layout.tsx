import type { Metadata, Viewport } from "next";
import { Gift } from "lucide-react";
import { Lora, Nunito } from "next/font/google";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { I18nProvider } from "@/components/i18n";
import { LoginLink } from "@/components/login-link";
import { isDark, Prefs } from "@/components/prefs";
import { Toaster } from "@/components/ui/sonner";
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

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await isDark()) ? "#1b2230" : "#fcfaf6", width: "device-width", initialScale: 1, viewportFit: "cover" };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const [{ data }, lang, dark] = await Promise.all([supabase.auth.getClaims(), getLang(), isDark()]);
  const t = await getT();
  const uid = data?.claims?.sub;
  const profile = uid
    ? (await supabase.from("profiles").select("name, avatar_url").eq("id", uid).single()).data
    : null;

  return (
    <html lang={lang} className={cn(nunito.variable, lora.variable, "h-full antialiased", dark && "dark")}>
      <body className="min-h-full flex flex-col">
        <I18nProvider lang={lang}>
          <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
              <Link href={uid ? "/groups" : "/"} className="flex h-11 items-center gap-2 font-heading text-lg font-bold tracking-tight">
                <span aria-hidden className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground"><Gift className="size-4" strokeWidth={2} /></span>
                {t.appName}
              </Link>
              {profile ? (
                <Link href="/profile" className="-mr-1 flex h-11 min-w-11 items-center justify-end gap-2 px-1 text-sm font-semibold" aria-label={t.profileAria}>
                  <span className="hidden sm:inline">{profile.name}</span>
                  <Avatar name={profile.name} url={profile.avatar_url} size={34} />
                </Link>
              ) : (
                <LoginLink label={t.login} />
              )}
            </div>
          </header>
          <main className="relative z-10 mx-auto w-full max-w-2xl flex-1 px-4 py-6">{children}</main>
          {/* Signed-in users find language and theme in the profile, like a settings screen. */}
          {!uid && <footer className="py-4"><Prefs className="justify-center" /></footer>}
          <Toaster position="top-center" richColors theme={dark ? "dark" : "light"} />
        </I18nProvider>
      </body>
    </html>
  );
}
