import { data } from '@/data'
import type { ProviderContext } from '@/core/module'
import { todayISO } from '@/core/dates'
import { useActiveSemester, useSettings } from './useSettings'

export function useProviderContext(): ProviderContext | null {
  const { data: settings } = useSettings()
  const { semester } = useActiveSemester()
  if (!settings || !semester) return null
  return { data, settings, semester, today: todayISO() }
}
