import { createServerClient } from "@supabase/ssr";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { cookieAttrs } from "@/lib/utils";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: cookieAttrs,
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // called from a Server Component: proxy refreshes cookies instead
          }
        },
      },
    },
  );
}

/**
 * Privileged server client: service_role key if set, otherwise anon key + APP_SECRET
 * header (rights granted in migration app_secret). Server only — always check rights first.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, key ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: key ? {} : { "x-app-secret": process.env.APP_SECRET ?? "" } },
  });
}

/** Current user (verified with the auth server) or redirect to /login. */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/login?next=${encodeURIComponent((await headers()).get("x-path") ?? "/groups")}`);
  return { supabase, user: data.user };
});
