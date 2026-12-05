"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

type WebApp = {
  initData: string;
  ready(): void;
  expand(): void;
  setHeaderColor(c: string): void;
  setBackgroundColor(c: string): void;
  BackButton: { show(): void; hide(): void; onClick(f: () => void): void; offClick(f: () => void): void };
};

const webApp = () => (window as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp;

/** Inside Telegram (Mini App): full height, matching colors, native back button. Does nothing in a normal browser. */
export function TgMiniApp({ dark }: { dark: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const entry = useRef(path); // screen the Mini App opened on: nothing to go back to from there

  useEffect(() => {
    const w = webApp();
    if (!w?.initData) return;
    const bg = dark ? "#000000" : "#f2f2f7";
    w.ready();
    w.expand();
    w.setHeaderColor(bg);
    w.setBackgroundColor(bg);
  }, [dark]);

  useEffect(() => {
    const w = webApp();
    if (!w?.initData) return;
    const back = () => router.back();
    if (path === entry.current || path === "/groups" || path === "/" || path === "/login") w.BackButton.hide();
    else w.BackButton.show();
    w.BackButton.onClick(back);
    return () => w.BackButton.offClick(back);
  }, [path, router]);

  return null;
}
