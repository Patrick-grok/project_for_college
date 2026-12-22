## Запуск

```bash
npm install        # установить зависимости (один раз)
npm run dev        # режим разработки → http://localhost:5173
npm test           # автотесты (оценки, сроки, заметки, резервная копия)
npm run build      # сборка в папку dist/ (с проверкой типов)
npm run preview    # посмотреть собранную версию → http://localhost:4173
```

## Push-уведомления: настройка один раз

Всё выполняется в папке `study-dashboard`. Ключи лежат в `supabase/.env.push`, в Git они не попадают.

1. Supabase → SQL Editor: выполнить `supabase/schema.sql` ещё раз (данные не пострадают).
2. Опубликовать функцию отправки:

   ```bash
   npx supabase login
   npx supabase link --project-ref <id проекта из адреса панели Supabase>
   npx supabase secrets set --env-file supabase/.env.push
   npx supabase functions deploy send-reminders --use-api
   ```

3. Supabase → SQL Editor: выполнить `supabase/push-cron.local.sql` (образец — `push-cron.example.sql`).
4. Опубликовать сайт, открыть на телефоне: Настройки → «Включить уведомления».

В `npm run dev` уведомления не работают: service worker есть только в собранной версии.
