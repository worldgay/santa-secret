import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Short-lived links to thank-you photos; storage RLS decides who may open each one. */
export async function thanksUrls(supabase: SupabaseClient, paths: (string | null | undefined)[]) {
  const list = [...new Set(paths.filter((p): p is string => !!p))];
  if (!list.length) return {} as Record<string, string>;
  const { data } = await supabase.storage.from("thanks").createSignedUrls(list, 60 * 60);
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path!, d.signedUrl]));
}
