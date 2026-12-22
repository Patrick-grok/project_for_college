import { supabase } from '@/data/supabase/client'

const VAPID_PUBLIC_KEY = 'BImSYdGcyzTwF5PvvamTga_NTRP-zt8Epf_xUVU5cPY1-qph7BBsuLZ06u0b3exFOiYnpq7ILJLIskp-MmgkiTk'

export type PushStatus = 'unsupported' | 'denied' | 'off' | 'on'

const isSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const currentTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration()
  return (await registration?.pushManager.getSubscription()) ?? null
}

export async function getPushStatus(): Promise<PushStatus> {
  if (!supabase || !isSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  const subscription = await currentSubscription()
  if (!subscription) return 'off'

  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('id, timezone')
    .eq('endpoint', subscription.endpoint)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return 'off'

  const timezone = currentTimezone()
  if (data.timezone !== timezone) {
    await supabase.from('push_subscriptions').update({ timezone }).eq('id', data.id)
  }
  return 'on'
}

export async function enablePush(): Promise<void> {
  if (!supabase || !isSupported()) throw new Error('Этот браузер не поддерживает уведомления')
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error('Браузер не дал разрешение на уведомления')
  }
  if (!(await navigator.serviceWorker.getRegistration())) {
    throw new Error('Service worker не запущен: проверяй уведомления на собранном сайте, а не в npm run dev')
  }
  const registration = await navigator.serviceWorker.ready

  await (await registration.pushManager.getSubscription())?.unsubscribe()
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: VAPID_PUBLIC_KEY,
  })

  const { keys } = subscription.toJSON()
  const { error } = await supabase.from('push_subscriptions').insert({
    endpoint: subscription.endpoint,
    p256dh: keys?.p256dh,
    auth: keys?.auth,
    timezone: currentTimezone(),
  })
  if (error) {
    await subscription.unsubscribe()
    throw new Error(
      error.code === 'PGRST205'
        ? 'Таблица уведомлений не создана — выполни supabase/schema.sql в Supabase ещё раз'
        : error.message,
    )
  }

  await registration.showNotification('Уведомления включены', {
    body: 'Напоминания будут приходить на это устройство',
    icon: '/notification-icon.png',
  })
}

export async function disablePush(): Promise<void> {
  if (!supabase || !isSupported()) return
  const subscription = await currentSubscription()
  if (!subscription) return
  await subscription.unsubscribe()
  await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint)
}
