import { runDueDraws } from "@/lib/run-draw";
import { createAdminClient } from "@/lib/supabase/server";
import { notify } from "@/lib/telegram";
import { esc, siteUrl, today } from "@/lib/utils";

// Daily job (Vercel Cron): auto-draw on the draw date + gift-day reminders.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("forbidden", { status: 403 });
  }
  await runDueDraws(undefined, true);

  const admin = createAdminClient();
  const { data: groups } = await admin
    .from("groups")
    .select("id, name, gift_date, members(user_id)")
    .not("drawn_at", "is", null)
    .in("gift_date", [today(), today(1), today(3)]);
  for (const g of groups ?? []) {
    const when = g.gift_date === today() ? "сегодня" : g.gift_date === today(1) ? "завтра" : "через 3 дня";
    await notify(
      (g.members as { user_id: string }[]).map((m) => m.user_id),
      `🎁 День вручения подарков в группе «${esc(g.name)}» — ${when}!\nНе забудьте подарок и отметьте статус: ${siteUrl()}/g/${g.id}`,
    );
  }
  return Response.json({ ok: true, reminded: groups?.length ?? 0 });
}
