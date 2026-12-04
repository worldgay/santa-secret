import { deleteWish } from "@/app/actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { WishItem } from "@/components/wish-item";
import { getGroup } from "@/lib/group";
import { ActionButton } from "../client";
import { DontGiftForm, WishForm } from "./forms";

export default async function WishlistPage({ params }: PageProps<"/g/[id]/wishlist">) {
  const { id } = await params;
  const { supabase, user } = await getGroup(id);
  const [{ data: items }, { data: me }] = await Promise.all([
    supabase.from("wishlist_items").select("id, title, comment, url, image_url, price").eq("group_id", id).eq("user_id", user.id).order("created_at"),
    supabase.from("members").select("dont_gift").match({ group_id: id, user_id: user.id }).single(),
  ]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>📝 Хочу в подарок</CardTitle>
          <CardDescription>Видите только вы и ваш Тайный Санта (после жеребьёвки).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {items?.length ? (
            <ul className="space-y-2">
              {items.map((w) => (
                <WishItem key={w.id} w={w}>
                  <ActionButton action={deleteWish.bind(null, id, w.id)} label="Удалить" />
                </WishItem>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Пока пусто — добавьте первое желание, Санте будет проще.</p>
          )}
          <WishForm groupId={id} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>🙅 Что точно не дарить</CardTitle>
          <CardDescription>Аллергии, «у меня уже есть», размеры одежды — всё, что поможет не промахнуться.</CardDescription>
        </CardHeader>
        <CardContent>
          <DontGiftForm groupId={id} value={me?.dont_gift ?? ""} />
        </CardContent>
      </Card>
    </div>
  );
}
