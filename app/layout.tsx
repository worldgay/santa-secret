import type { Metadata, Viewport } from "next";
import { Gift } from "lucide-react";
import Link from "next/link";
import Script from "next/script";
import { Avatar } from "@/components/avatar";
import { Bell } from "@/components/bell";
import { HeaderSwing } from "@/components/header-swing";
import { WinterGround } from "@/components/winter-ground";
import { Baubles, FestiveFall } from "@/components/festive";
import { I18nProvider } from "@/components/i18n";
import { LangSelect } from "@/components/lang-select";
import { LoginLink } from "@/components/login-link";
import { TgMiniApp } from "@/components/tg-mini-app";
import { isDark, Prefs } from "@/components/prefs";
import { Toaster } from "@/components/ui/sonner";
import { getLang, getT } from "@/lib/i18n-server";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t.metaTitle,
    description: t.metaDesc,
    // iPhone: "Share > Add to Home Screen" opens full-screen like an app
    appleWebApp: { capable: true, title: "Тайный Санта", statusBarStyle: "black-translucent" },
  };
}

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await isDark()) ? "#000000" : "#f2f2f7", width: "device-width", initialScale: 1, viewportFit: "cover" };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const [{ data }, lang, dark] = await Promise.all([supabase.auth.getClaims(), getLang(), isDark()]);
  const t = await getT();
  const uid = data?.claims?.sub;
  const [profile, unread] = uid
    ? await Promise.all([
        supabase.from("profiles").select("name, avatar_url").eq("id", uid).single().then((r) => r.data),
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("read", false).then((r) => r.count ?? 0),
      ])
    : [null, 0];

  return (
    // telegram-web-app.js writes --tg-viewport-* vars into <html style> before hydration
    <html lang={lang} className={cn("h-full antialiased", dark && "dark")} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <WinterGround />
        <FestiveFall />
        <div aria-hidden className="snow-ground" />
        <I18nProvider lang={lang}>
          <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
              <Link href={uid ? "/groups" : "/"} className="flex h-11 items-center gap-2 font-heading text-lg font-bold tracking-tight">
                <span aria-hidden className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground"><Gift className="size-4" strokeWidth={2} /></span>
                {t.appName}
              </Link>
              <div className="flex items-center gap-1">
              <LangSelect />
              {uid && <Bell key={unread} uid={uid} unread={unread} />}
              {profile ? (
                <Link href="/profile" className="-mr-1 flex h-11 min-w-11 items-center justify-end gap-2 px-1 text-sm font-semibold" aria-label={t.profileAria}>
                  <span className="hidden sm:inline">{profile.name}</span>
                  <Avatar name={profile.name} url={profile.avatar_url} size={34} />
                </Link>
              ) : (
                <LoginLink label={t.login} />
              )}
              </div>
            </div>
            <HeaderSwing />
            <Baubles />
          </header>
          <main className="relative z-10 mx-auto w-full max-w-2xl flex-1 px-4 py-6">{children}</main>
          {/* Language lives in the header for everyone; signed-in users find the theme in the profile. */}
          {!uid && (
            <footer className="relative z-10 flex items-center justify-center gap-1 py-4 text-sm text-muted-foreground">
              <Link href="/help" className="inline-flex h-11 items-center px-2.5 hover:text-foreground">{t.helpLink}</Link>
              <span aria-hidden className="h-4 w-px bg-border" />
              <a href="/santa-secret.apk" download className="inline-flex h-11 items-center px-2.5 hover:text-foreground">{t.androidLink}</a>
              <span aria-hidden className="h-4 w-px bg-border" />
              <Prefs lang={false} />
            </footer>
          )}
          <Toaster position="top-center" richColors theme={dark ? "dark" : "light"} />
        </I18nProvider>
        <TgMiniApp dark={dark} />
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </body>
    </html>
  );
}
