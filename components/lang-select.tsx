"use client";

import { ChevronDown, Globe } from "lucide-react";
import { setLang } from "@/app/actions";
import { useLang, useT } from "@/components/i18n";
import { LANG_NAMES, LANGS } from "@/lib/i18n";

/** Header language switch: a native select (keyboard and screen-reader friendly) that saves on change. */
export function LangSelect() {
  const lang = useLang();
  const t = useT();
  return (
    // key: React resets a form after its action runs, back to the old defaultValue; a new key per
    // language remounts the select so it shows the language the page now has.
    <form key={lang} action={setLang} className="relative flex h-11 items-center text-sm font-semibold text-muted-foreground hover:text-foreground">
      <Globe aria-hidden className="pointer-events-none absolute left-2 size-4" />
      <select
        name="lang"
        aria-label={t.language}
        defaultValue={lang}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="h-11 cursor-pointer appearance-none rounded-full bg-transparent pl-8 pr-7 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {LANGS.map((l) => (
          <option key={l} value={l} className="bg-card text-foreground">
            {LANG_NAMES[l]}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2 size-3.5" />
    </form>
  );
}
