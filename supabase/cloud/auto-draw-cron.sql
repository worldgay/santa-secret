-- Cloud only (not a migration: a local stack must not ping production).
-- Every 5 minutes pg_cron asks the site to run due draws, so an auto-draw happens minutes after
-- the draw date starts instead of waiting for the daily Vercel cron. The endpoint is idempotent.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('auto-draw', '*/5 * * * *',
  $$ select net.http_get('https://santa-secret-lyart.vercel.app/api/draws') $$);
