create extension if not exists pg_cron;
create extension if not exists pg_net;

delete from vault.secrets where name in ('push_function_url', 'push_cron_secret');
select vault.create_secret('<SUPABASE_URL>/functions/v1/send-reminders', 'push_function_url');
select vault.create_secret('<CRON_SECRET>', 'push_cron_secret');

select cron.schedule('send-reminders', '* * * * *', $$
  select net.http_post(
    url     := (select decrypted_secret from vault.decrypted_secrets where name = 'push_function_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_secret')
    ),
    body    := '{}'::jsonb
  );
$$);
