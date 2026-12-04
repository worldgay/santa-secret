import { signOut } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Профиль</h1>
      <Card>
        <CardContent>
          <ProfileForm name={profile?.name ?? ""} avatarUrl={profile?.avatar_url ?? null} email={user.email ?? ""} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>🔔 Уведомления в Telegram</CardTitle>
          <CardDescription>О жеребьёвке, новых сообщениях и приближении дня вручения.</CardDescription>
        </CardHeader>
        <CardContent>
          {tg ? (
            <p className="font-semibold text-pine">✅ Telegram подключён</p>
          ) : bot ? (
            <a
              href={`https://t.me/${bot}?start=${linkPayload(user.id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: "lg", variant: "secondary" })}
            >
              Подключить Telegram
            </a>
          ) : (
            <p className="text-sm text-muted-foreground">Бот уведомлений пока не настроен.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <form action={signOut}>
            <Button type="submit" variant="outline" size="lg">Выйти</Button>
          </form>
          <DeleteAccount />
        </CardContent>
      </Card>
    </div>
  );
}
