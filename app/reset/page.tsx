import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n-server";
import { createClient } from "@/lib/supabase/server";
import { ResetForm } from "./reset-form";

/** Reached from the password-reset email: the link has already signed the user in. */
export default async function ResetPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login?mode=forgot");
  const t = (await getT()).auth;
  return (
    <div className="mx-auto max-w-sm space-y-5">
      <h1 className="text-center text-2xl font-bold">{t.newPassword}</h1>
      <ResetForm />
    </div>
  );
}
