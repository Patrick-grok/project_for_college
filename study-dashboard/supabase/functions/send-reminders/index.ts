import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3'

interface DueNotification {
  subscription_id: string
  kind: string
  ref_id: string
  due_key: string
  endpoint: string
  p256dh: string
  auth: string
  title: string
  body: string
  url: string
}

function env(name: string): string {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Не задан секрет ${name}`)
  return value
}

const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>
const db = createClient(env('SUPABASE_URL'), secretKeys.default ?? env('SUPABASE_SERVICE_ROLE_KEY'))
const cronSecret = env('CRON_SECRET')
const vapidDetails = {
  subject: env('VAPID_SUBJECT'),
  publicKey: env('VAPID_PUBLIC_KEY'),
  privateKey: env('VAPID_PRIVATE_KEY'),
}

async function send(n: DueNotification): Promise<boolean> {
  try {
    const request = webpush.generateRequestDetails(
      { endpoint: n.endpoint, keys: { p256dh: n.p256dh, auth: n.auth } },
      JSON.stringify({ title: n.title, body: n.body, url: n.url, tag: `${n.kind}-${n.ref_id}` }),
      { vapidDetails, TTL: 12 * 60 * 60, urgency: 'high' },
    )
    const response = await fetch(request.endpoint, {
      method: request.method,
      headers: request.headers as Record<string, string>,
      body: request.body,
      signal: AbortSignal.timeout(10_000),
    })
    if (response.ok) return true
    if (response.status === 404 || response.status === 410) {
      await db.from('push_subscriptions').delete().eq('id', n.subscription_id)
      return false
    }
    console.error(`push ${response.status}: ${await response.text()}`)
  } catch (e) {
    console.error('push', e)
  }
  await db.from('push_log').delete().match({
    subscription_id: n.subscription_id,
    kind: n.kind,
    ref_id: n.ref_id,
    due_key: n.due_key,
  })
  return false
}

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== cronSecret) return new Response('Forbidden', { status: 403 })

  const { data, error } = await db.rpc('claim_due_notifications')
  if (error) {
    console.error(error)
    return Response.json({ error: error.message }, { status: 500 })
  }
  const results = await Promise.all((data as DueNotification[]).map(send))
  return Response.json({ due: results.length, sent: results.filter(Boolean).length })
})
