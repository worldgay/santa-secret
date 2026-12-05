import { describe, expect, it } from "vitest";
import { toEmail } from "./email";

describe("toEmail", () => {
  it("drops the leading emoji and the link from the subject, links the URL in the body", () => {
    const { subject, html } = toEmail("🎅 Тайный Санта написал вам в группе «Офис»: https://x.app/g/1/santa");
    expect(subject).toBe("Тайный Санта написал вам в группе «Офис»");
    expect(html).toContain('<a href="https://x.app/g/1/santa">https://x.app/g/1/santa</a>');
  });

  it("strips Telegram tags from the subject and keeps line breaks in the body", () => {
    const { subject, html } = toEmail("<b>Жеребьёвка прошла</b>\nОткройте сайт");
    expect(subject).toBe("Жеребьёвка прошла");
    expect(html).toContain("<br>");
  });
});
