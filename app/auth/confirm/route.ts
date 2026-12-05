import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/utils";

/**
 * Landing for links in auth emails (sign-up confirmation, password reset).
 * Accepts both `token_hash` (works in any browser) and the PKCE `code`
 * (only in the browser that asked for the email).
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const next = safeNext(q.get("next"));
  const supabase = await createClient();
  const tokenHash = q.get("token_hash");
  const code = q.get("code");
  const { error } = tokenHash
    ? await supabase.auth.verifyOtp({ type: (q.get("type") ?? "email") as EmailOtpType, token_hash: tokenHash })
    : code
      ? await supabase.auth.exchangeCodeForSession(code)
      : { error: new Error("no token") };
  const to = error ? `/login?notice=link&next=${encodeURIComponent(next)}` : next;
  return NextResponse.redirect(new URL(to, request.url));
}
