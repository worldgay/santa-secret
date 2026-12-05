import Link from "next/link";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n-server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/utils";
import { AuthForm } from "./auth-form";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { mode, next } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const nextPath = safeNext(next);
  if (data.user) redirect(nextPath);
  const register = mode === "register";
  const tt = await getT();
  const t = tt.auth;
  const q = (m?: string) => `/login?${new URLSearchParams({ ...(m ? { mode: m } : {}), next: nextPath })}`;

  return (
    <div className="mx-auto max-w-sm space-y-5">
      <h1 className="text-center text-2xl font-bold">{register ? t.register : t.login}</h1>
      <AuthForm register={register} next={nextPath} />
      <p className="text-center text-sm text-muted-foreground">
        {register ? t.haveAccount : t.firstTime}
        <Link className="inline-flex h-11 items-center font-semibold text-primary underline-offset-4 hover:underline" href={q(register ? undefined : "register")}>
          {register ? tt.login : t.signUpLink}
        </Link>
      </p>
    </div>
  );
}
