import { deleteWish } from "@/app/actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { WishItem } from "@/components/wish-item";
import { getGroup } from "@/lib/group";
import { getT } from "@/lib/i18n-server";
import { ActionButton } from "../client";
import { DontGiftForm, WishForm } from "./forms";

export default async function WishlistPage({ params }: PageProps<"/g/[id]/wishlist">) {
  const { id } = await params;
  const { supabase, user } = await getGroup(id);
  const tt = await getT();
  const t = tt.wish;
  const [{ data: items }, { data: me }] = await Promise.all([
    supabase.from("wishlist_items").select("id, title, comment, url, image_url, price").eq("group_id", id).eq("user_id", user.id).order("created_at"),
    supabase.from("members").select("dont_gift").match({ group_id: id, user_id: user.id }).single(),
  ]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{t.title}</CardTitle>
          <CardDescription>{t.desc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {items?.length ? (
            <ul className="space-y-2">
              {items.map((w) => (
                <WishItem key={w.id} w={w}>
                  <ActionButton action={deleteWish.bind(null, id, w.id)} label={tt.remove} />
                </WishItem>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t.empty}</p>
          )}
          <WishForm groupId={id} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.dontTitle}</CardTitle>
          <CardDescription>{t.dontDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          <DontGiftForm groupId={id} value={me?.dont_gift ?? ""} />
        </CardContent>
      </Card>
    </div>
  );
}
