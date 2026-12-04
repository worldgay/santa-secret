import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";

const token = () => process.env.TELEGRAM_BOT_TOKEN;

export async function tgSend(chatId: number, text: string) {
  if (!token()) return;
  await fetch(`https://api.telegram.org/bot${token()}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", link_preview_options: { is_disabled: true } }),
  }).catch(() => {});
}

/** Best-effort Telegram notification to every user that linked the bot. */
export async function notify(userIds: string[], text: string) {
  if (!token() || userIds.length === 0) return;
  const { data } = await createAdminClient().from("tg_links").select("chat_id").in("user_id", userIds);
  await Promise.all((data ?? []).map((l) => tgSend(l.chat_id, text)));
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
