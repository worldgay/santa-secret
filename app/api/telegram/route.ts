import { createAdminClient } from "@/lib/supabase/server";
import { openAppButton, parseLinkPayload, tgSend } from "@/lib/telegram";
import { siteUrl } from "@/lib/utils";

// Points the bot (webhook + menu button that opens the Mini App) at this deployment. Idempotent and harmless to repeat: it can only
// set our own URL with our own secret, so open the route once after setting the env vars.
export async function GET() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!token || !secret) return Response.json({ ok: false, error: "bot not configured" }, { status: 503 });
  const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: `${siteUrl()}/api/telegram`, secret_token: secret, allowed_updates: ["message"] }),
  });
  const { ok, description } = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string };
  const btn = openAppButton();
  const menu = btn
    ? await fetch(`https://api.telegram.org/bot${token}/setChatMenuButton`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ menu_button: { type: "web_app", text: "Открыть", web_app: btn.web_app } }),
      }).then((r) => r.json()).then((j: { ok?: boolean }) => !!j.ok).catch(() => false)
    : false;
  return Response.json({ ok: !!ok, description, menu });
}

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
  const { data: linked } = await createAdminClient().from("tg_links").select("chat_id").eq("chat_id", chatId).limit(1);
  await tgSend(
    chatId,
    linked?.length
      ? `Уведомления уже подключены 🎄 Пишите Санте и получателю на сайте: ${siteUrl()}/groups\nОтключить уведомления: /stop`
      : `Привет! Я бот «Тайного Санты» 🎄\nЧтобы получать уведомления, нажмите «Подключить Telegram» в профиле: ${siteUrl()}/profile`,
  );
  return Response.json({ ok: true });
}
