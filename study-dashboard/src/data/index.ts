import Dexie from 'dexie'
import type { DataSource } from './repositories'
import { createDexieDataSource } from './dexie/dexieDataSource'
import { AppDatabase } from './dexie/db'
import { createSupabaseDataSource } from './supabase/supabaseDataSource'
import { createOfflineAwareDataSource } from './offline/offlineDataSource'
import { supabase } from './supabase/client'

let current: DataSource = createDexieDataSource()

export const data: DataSource = new Proxy({} as DataSource, {
  get: (_target, prop) => current[prop as keyof DataSource],
})

const mirrorName = (userId: string) => `study-cache-${userId}`

export function connectUserData(userId: string) {
  if (!supabase) throw new Error('Supabase не настроен')
  current = createOfflineAwareDataSource(
    createSupabaseDataSource(supabase),
    createDexieDataSource(new AppDatabase(mirrorName(userId))),
  )
}

export async function disconnectUserData(userId: string) {
  current = createDexieDataSource()
  await Dexie.delete(mirrorName(userId))
}

export { isRemoteMode } from './supabase/client'
export type * from './types'
export type * from './repositories'
export { DEFAULT_SETTINGS, CONTROL_TYPE_LABELS, STUDY_EVENT_TYPE_LABELS } from './types'
