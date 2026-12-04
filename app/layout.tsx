import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Toaster } from "@/components/ui/sonner";
import { createClient } from "@/lib/supabase/server";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "Тайный Санта — обмен подарками",
  description: "Анонимный новогодний обмен подарками в группе: жеребьёвка, вишлисты, анонимный чат.",
};

export const viewport: Viewport = { themeColor: "#c0392b", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  const profile = uid
    ? (await supabase.from("profiles").select("name, avatar_url").eq("id", uid).single()).data
    : null;

  return (
    <html lang="ru" className={`${nunito.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <div className="snow" aria-hidden />
        <header className="sticky top-0 z-20 bg-primary text-primary-foreground shadow-md">
          <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
            <Link href={uid ? "/groups" : "/"} className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
              <span aria-hidden>🎅</span> Тайный Санта
            </Link>
            {profile ? (
              <Link href="/profile" className="flex items-center gap-2 text-sm font-semibold" aria-label="Профиль">
                <span className="hidden sm:inline">{profile.name}</span>
                <Avatar name={profile.name} url={profile.avatar_url} size={34} />
              </Link>
            ) : (
              <Link href="/login" className="text-sm font-semibold underline-offset-4 hover:underline">Войти</Link>
            )}
          </div>
          <div className="h-1.5 bg-[repeating-linear-gradient(90deg,var(--gold)_0_14px,white_14px_28px,var(--pine)_28px_42px,white_42px_56px)]" aria-hidden />
        </header>
        <main className="relative z-10 mx-auto w-full max-w-2xl flex-1 px-4 py-6">{children}</main>
        <footer className="relative z-10 py-6 text-center text-xs text-muted-foreground">С Новым годом! 🎄</footer>
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
