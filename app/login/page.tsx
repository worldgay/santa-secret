import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AuthForm } from "./auth-form";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { mode, next } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const nextPath = typeof next === "string" ? next : "/groups";
  if (data?.claims) redirect(nextPath);
  const register = mode === "register";
  const q = (m?: string) => `/login?${new URLSearchParams({ ...(m ? { mode: m } : {}), next: nextPath })}`;

  return (
    <div className="mx-auto max-w-sm space-y-5">
      <div className="text-center">
        <div className="text-5xl" aria-hidden>{register ? "🦌" : "🎅"}</div>
        <h1 className="mt-2 text-2xl font-extrabold">{register ? "Регистрация" : "Вход"}</h1>
      </div>
      <AuthForm register={register} next={nextPath} />
      <p className="text-center text-sm text-muted-foreground">
        {register ? "Уже есть аккаунт? " : "Впервые здесь? "}
        <Link className="font-semibold text-primary underline-offset-4 hover:underline" href={q(register ? undefined : "register")}>
          {register ? "Войти" : "Зарегистрироваться"}
        </Link>
      </p>
    </div>
  );
}
