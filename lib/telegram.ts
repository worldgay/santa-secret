import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { emailSend } from "@/lib/email";
import { createAdminClient } from "@/lib/supabase/server";
import { bellEntry, isDemoEmail, siteUrl } from "@/lib/utils";

const token = () => process.env.TELEGRAM_BOT_TOKEN;

/** "Open app" button that launches the site as a Telegram Mini App (Telegram allows only https). */
export const openAppButton = () =>
  siteUrl().startsWith("https://") ? { text: "🎁 Открыть приложение", web_app: { url: `${siteUrl()}/groups` } } : null;

export async function tgSend(chatId: number, text: string) {
  if (!token()) return;
  const btn = openAppButton();
  await fetch(`https://api.telegram.org/bot${token()}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", link_preview_options: { is_disabled: true },
      ...(btn && { reply_markup: { inline_keyboard: [[btn]] } }) }),
  }).catch(() => {});
}

/** Best-effort notification: the in-app bell, Telegram for users that linked the bot, email (when Brevo is set up). */
export async function notify(userIds: string[], text: string) {
  if (userIds.length === 0) return;
  const admin = createAdminClient();
  const bell = bellEntry(text);
  await Promise.all([
    admin.from("notifications").insert(userIds.map((user_id) => ({ user_id, ...bell }))).then(() => {}),
    token() &&
      admin.from("tg_links").select("chat_id").in("user_id", userIds)
        .then(({ data }) => Promise.all((data ?? []).map((l) => tgSend(l.chat_id, text)))),
    process.env.BREVO_API_KEY &&
      admin.rpc("svc_user_emails", { p_ids: userIds })
        .then(({ data }) => emailSend(((data ?? []) as { email: string }[]).map((r) => r.email).filter((e) => !isDemoEmail(e)), text)),
  ]);
}

// Deep-link payload for t.me/<bot>?start=<payload>: uuid without dashes + HMAC (<= 64 chars).
const sign = (id: string) => createHmac("sha256", token() ?? "").update(id).digest("base64url").slice(0, 22);

export function linkPayload(userId: string) {
  return `${userId.replace(/-/g, "")}_${sign(userId)}`;
}

export function parseLinkPayload(payload: string): string | null {
  const m = /^([0-9a-f]{32})_([\w-]{22})$/.exec(payload);
  if (!m) return null;
  const h = m[1];
  const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  const a = Buffer.from(sign(id));
  const b = Buffer.from(m[2]);
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}
