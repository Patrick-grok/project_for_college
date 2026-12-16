import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router'
import type { LucideIcon } from 'lucide-react'
import type { DataSource, ISODate, Settings, Semester } from '@/data'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
  order: number
  mobile?: boolean
}

export interface DashboardWidget {
  id: string
  order: number
  span?: 1 | 2 | 3
  component: ComponentType
}

export interface SettingsSection {
  id: string
  order: number
  component: ComponentType
}

export interface ProviderContext {
  data: DataSource
  settings: Settings
  semester: Semester
  today: ISODate
}

export interface AgendaItem {
  id: string
  source: string
  refId: string
  kindLabel: string
  icon: LucideIcon
  accentClass: string
  title: string
  subtitle?: string
  date: ISODate
  time?: string | null
  overdueLabel?: string
  done: boolean
  href?: string
}

export interface DateRange {
  from: ISODate
  to: ISODate
}

export interface AgendaProvider {
  id: string
  getItems(ctx: ProviderContext, range: DateRange): Promise<AgendaItem[]>
}

export interface AttentionItem {
  id: string
  severity: 'danger' | 'warning'
  tag?: string
  title: string
  description: string
  href?: string
}

export interface AttentionProvider {
  id: string
  getItems(ctx: ProviderContext): Promise<AttentionItem[]>
}

export interface ModuleDefinition {
  id: string
  title: string
  routes?: RouteObject[]
  nav?: NavItem[]
  dashboardWidgets?: DashboardWidget[]
  settingsSections?: SettingsSection[]
  agendaProviders?: AgendaProvider[]
  attentionProviders?: AttentionProvider[]
}

export function defineModule(module: ModuleDefinition): ModuleDefinition {
  return module
}
