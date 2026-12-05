import { CircleHelp } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Prefs } from "@/components/prefs";
import { getT } from "@/lib/i18n-server";
import { requireUser } from "@/lib/supabase/server";
import { linkPayload } from "@/lib/telegram";
import { DeleteAccount, ProfileForm } from "./profile-forms";

export default async function ProfilePage() {
  const { supabase, user } = await requireUser();
  const [{ data: profile }, { data: tg }] = await Promise.all([
    supabase.from("profiles").select("name, avatar_url").eq("id", user.id).single(),
    supabase.from("tg_links").select("user_id").eq("user_id", user.id).maybeSingle(),
  ]);
  const bot = process.env.TELEGRAM_BOT_USERNAME;
  const tt = await getT();
  const t = tt.profile;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t.title}</h1>
      <Card>
        <CardContent>
          <ProfileForm name={profile?.name ?? ""} avatarUrl={profile?.avatar_url ?? null} email={user.email ?? ""} />
        </CardContent>
      </Card>

      {/* Hidden until the bot exists: a card with nothing to press is noise. */}
      {(tg || bot) && (
        <Card>
          <CardHeader>
            <CardTitle>{t.tgTitle}</CardTitle>
            <CardDescription>{t.tgDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            {tg ? (
              <p className="font-semibold text-pine">{t.tgLinked}</p>
            ) : (
              <a
                href={`https://t.me/${bot}?start=${linkPayload(user.id)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "secondary" })}
              >
                {t.tgConnect}
              </a>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t.prefs}</CardTitle>
        </CardHeader>
        <CardContent>
          <Prefs className="-ml-2.5" />
        </CardContent>
      </Card>

      <Link href="/help" className={buttonVariants({ variant: "secondary", size: "lg", className: "w-full" })}>
        <CircleHelp aria-hidden data-icon="inline-start" />
        {tt.helpLink}
      </Link>
      <form action={signOut}>
        <Button type="submit" variant="outline" size="lg" className="w-full">{t.signOut}</Button>
      </form>
      {/* Destructive action kept quiet and apart, at the very bottom (HIG / Material account settings). */}
      <div className="flex justify-center pt-2">
        <DeleteAccount />
      </div>
    </div>
  );
}
