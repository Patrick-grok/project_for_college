import type { ModuleDefinition } from './module'

let registered: ModuleDefinition[] = []

export function registerModules(list: ModuleDefinition[]) {
  registered = list
}

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order

export const getModules = () => registered
export const getNavItems = () => registered.flatMap((m) => m.nav ?? []).sort(byOrder)
export const getDashboardWidgets = () => registered.flatMap((m) => m.dashboardWidgets ?? []).sort(byOrder)
export const getSettingsSections = () => registered.flatMap((m) => m.settingsSections ?? []).sort(byOrder)
export const getAgendaProviders = () => registered.flatMap((m) => m.agendaProviders ?? [])
export const getAttentionProviders = () => registered.flatMap((m) => m.attentionProviders ?? [])
