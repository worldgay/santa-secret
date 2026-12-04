import { createAdminClient } from "@/lib/supabase/server";
import { parseLinkPayload, tgSend } from "@/lib/telegram";
import { siteUrl } from "@/lib/utils";

// Telegram webhook: links a chat to a user via /start <signed payload>.
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return new Response("forbidden", { status: 403 });
  }
  const update = await req.json().catch(() => null);
  const msg = update?.message;
  if (!msg?.chat?.id || typeof msg.text !== "string") return Response.json({ ok: true });

  const chatId: number = msg.chat.id;
  const [cmd, payload] = msg.text.trim().split(/\s+/, 2);
  if (cmd === "/start" && payload) {
    const userId = parseLinkPayload(payload);
    if (userId) {
      const { error } = await createAdminClient().from("tg_links").upsert({ user_id: userId, chat_id: chatId });
      await tgSend(chatId, error ? "Не получилось подключить уведомления, попробуйте ещё раз из профиля." : "🎅 Готово! Буду присылать сюда новости о жеребьёвке, сообщения от Санты и напоминания о дне вручения.");
      return Response.json({ ok: true });
    }
  }
  if (cmd === "/stop") {
    await createAdminClient().from("tg_links").delete().eq("chat_id", chatId);
    await tgSend(chatId, "Уведомления отключены. Включить снова можно в профиле на сайте.");
    return Response.json({ ok: true });
  }
  await tgSend(chatId, `Привет! Я бот «Тайного Санты» 🎄\nЧтобы получать уведомления, нажмите «Подключить Telegram» в профиле: ${siteUrl()}/profile`);
  return Response.json({ ok: true });
}
