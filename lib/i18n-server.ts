import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { dict, isLang, type Lang } from "@/lib/i18n";

export const getLang = cache(async (): Promise<Lang> => {
  const v = (await cookies()).get("lang")?.value;
  return isLang(v) ? v : "ru";
});

export const getT = async () => dict(await getLang());
