import { signOut } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  const t = (await getT()).profile;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t.title}</h1>
      <Card>
        <CardContent>
          <ProfileForm name={profile?.name ?? ""} avatarUrl={profile?.avatar_url ?? null} email={user.email ?? ""} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.tgTitle}</CardTitle>
          <CardDescription>{t.tgDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          {tg ? (
            <p className="font-semibold text-pine">{t.tgLinked}</p>
          ) : bot ? (
            <a
              href={`https://t.me/${bot}?start=${linkPayload(user.id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "secondary" })}
            >
              {t.tgConnect}
            </a>
          ) : (
            <p className="text-sm text-muted-foreground">{t.tgNotSetup}</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <form action={signOut}>
            <Button type="submit" variant="outline">{t.signOut}</Button>
          </form>
          <DeleteAccount />
        </CardContent>
      </Card>
    </div>
  );
}
