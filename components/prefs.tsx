import { Moon, Sun } from "lucide-react";
import { cookies } from "next/headers";
import { setLang, setTheme } from "@/app/actions";
import { LANG_NAMES, LANGS } from "@/lib/i18n";
import { getLang, getT } from "@/lib/i18n-server";
import { cn } from "@/lib/utils";

export const isDark = async () => (await cookies()).get("theme")?.value !== "light"; // dark by default

/** Language as text links (optional), theme as an icon. Guest footer and the profile page. 44px targets. */
export async function Prefs({ className, lang: showLang = true }: { className?: string; lang?: boolean }) {
  const [lang, dark, t] = await Promise.all([getLang(), isDark(), getT()]);
  const themeLabel = dark ? t.toLight : t.toDark;
  return (
    <div className={cn("flex items-center gap-1 text-sm text-muted-foreground", className)}>
      {showLang && <><form action={setLang} className="flex" aria-label={t.language}>
        {LANGS.map((l) => (
          <button
            key={l}
            name="lang"
            value={l}
            aria-pressed={l === lang}
            className={cn("h-11 px-2.5 hover:text-foreground", l === lang && "font-bold text-foreground")}
          >
            {LANG_NAMES[l]}
          </button>
        ))}
      </form>
      <span aria-hidden className="h-4 w-px bg-border" /></>}
      <form action={setTheme}>
        <button
          name="theme"
          value={dark ? "light" : "dark"}
          aria-label={themeLabel}
          title={themeLabel}
          className="grid size-11 place-items-center rounded-full hover:text-foreground"
        >
          {dark ? <Sun aria-hidden className="size-4" /> : <Moon aria-hidden className="size-4" />}
        </button>
      </form>
    </div>
  );
}
