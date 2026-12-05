// Email copy of the Telegram notifications, sent through the Brevo transactional API.
// Off until BREVO_API_KEY and EMAIL_FROM are set.

/** Telegram-style text (HTML-escaped, may start with an emoji) to an email subject and HTML body. */
export function toEmail(text: string) {
  const plain = text.replace(/<[^>]+>/g, "");
  const subject = plain.split(/:\s|\n/)[0].replace(/^[^\p{L}\p{N}«"]+/u, "").trim().slice(0, 120) || "Тайный Санта";
  const html = text
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')
    .replace(/\n/g, "<br>");
  return { subject, html: `<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:16px;line-height:1.5">${html}</div>` };
}

/** Best-effort: one request per recipient so addresses are never shown to each other. */
export async function emailSend(to: string[], text: string) {
  const key = process.env.BREVO_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from || to.length === 0) return;
  const { subject, html } = toEmail(text);
  await Promise.all(
    to.map((email) =>
      fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ sender: { name: "Тайный Санта", email: from }, to: [{ email }], subject, htmlContent: html }),
      }).catch(() => {}),
    ),
  );
}
