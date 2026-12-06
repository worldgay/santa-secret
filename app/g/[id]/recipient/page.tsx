import { Hourglass } from "lucide-react";
import { EmptyNote } from "@/components/empty-note";
import { loadMessages } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { Chat } from "@/components/chat";
import { StatusToggle } from "@/components/status-toggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThanksCard } from "@/components/thanks";
import { WishItem } from "@/components/wish-item";
import { getGroup } from "@/lib/group";
import { fmtMoney } from "@/lib/i18n";
import { getLang, getT } from "@/lib/i18n-server";
import { thanksUrls } from "@/lib/thanks";

export default async function RecipientPage({ params }: PageProps<"/g/[id]/recipient">) {
  const { id } = await params;
  const { supabase, user, group } = await getGroup(id);
  const lang = await getLang();
  const tt = await getT();
  const t = tt.recipient;
  // only my own pair; in anonymous groups the database leaves out the name and id
  const { data } = await supabase.rpc("my_recipient", { p_group: id });
  const a = data?.[0] as
    | { name: string | null; avatar_url: string | null; alias: string; dont_gift: string; bought: boolean; received: boolean }
    | undefined;
  if (!a) return <EmptyNote icon={Hourglass} text={t.none} />;

  // RLS shows me my own items and my receiver's, nobody else's
  const [{ data: items }, messages, { data: thx }] = await Promise.all([
    supabase.from("wishlist_items").select("id, title, comment, url, image_url, price").eq("group_id", id).neq("user_id", user.id).order("created_at"),
    loadMessages(id, false),
    // my own pair row (RLS: giver only): the receiver's thank-you
    supabase.from("assignments").select("thanks, thanks_photo").eq("group_id", id).eq("giver_id", user.id).maybeSingle(),
  ]);
  const photo = thx?.thanks_photo ? (await thanksUrls(supabase, [thx.thanks_photo]))[thx.thanks_photo] ?? null : null;
  const name = group.anonymous ? tt.group.member(a.alias) : (a.name ?? t.fallbackName);

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <div className="relative overflow-hidden bg-wax px-5 py-6 text-center text-wax-foreground">
          <div aria-hidden className="snow" />
          <div className="relative">
            <p className="text-sm opacity-90">{t.youAreSanta}</p>
            <div className="mt-3 flex justify-center">
              <Avatar name={a.name ?? "#"} url={a.avatar_url} size={88} />
            </div>
            <p className="mt-2 font-heading text-2xl font-bold">{name}</p>
            <p className="text-sm opacity-90">{t.budget(fmtMoney(group.budget, lang))}</p>
            {group.anonymous && <p className="mt-1 text-xs opacity-90">{t.anonHint}</p>}
          </div>
        </div>
        <CardContent className="space-y-2 pt-4">
          <StatusToggle groupId={id} kind="bought" value={a.bought} />
          {a.received && <p className="text-center text-sm font-semibold text-pine">{t.receivedNote(name)}</p>}
          <p className="text-center text-xs text-muted-foreground">{t.secret}</p>
        </CardContent>
      </Card>

      {(thx?.thanks || photo) && (
        <Card className="overflow-hidden">
          <div className="relative overflow-hidden bg-ribbon px-5 py-6 text-center text-ribbon-foreground">
            <div aria-hidden className="snow" />
            <div className="relative space-y-4">
              <div>
                <p className="font-heading text-2xl font-bold">{tt.thanks.giverTitle}</p>
                <p className="text-sm opacity-90">{tt.thanks.giverDesc(name)}</p>
              </div>
              <ThanksCard text={thx?.thanks ?? null} photo={photo} className="thanks-drop" />
            </div>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t.wishlist}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {items?.length ? (
            <ul className="space-y-2">
              {items.map((w) => (
                <WishItem key={w.id} w={w} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t.wishEmpty}</p>
          )}
          {a.dont_gift && (
            <div className="rounded-xl bg-destructive/10 p-3 text-sm">
              <p className="font-bold text-destructive">{t.dontGift}</p>
              <p className="whitespace-pre-wrap">{a.dont_gift}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.chatWith(name)}</CardTitle>
          <CardDescription>{t.chatDesc(name)}</CardDescription>
        </CardHeader>
        <CardContent>
          <Chat groupId={id} toSanta={false} initial={messages} otherName={name} />
        </CardContent>
      </Card>
    </div>
  );
}
