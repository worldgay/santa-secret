import { runDueDraws } from "@/lib/run-draw";

// Frequent auto-draw ping (pg_cron in Supabase calls it every 5 minutes; Vercel Hobby cron is daily).
// Public on purpose: it only draws groups whose date has come, which any page visit already does.
export async function GET() {
  await runDueDraws();
  return Response.json({ ok: true });
}
