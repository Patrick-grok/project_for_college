import { CalendarDays, FileText, Flag, GraduationCap, type LucideIcon } from 'lucide-react'
import type { AgendaItem } from '@/core/module'
import type { ISODate, StudyEventType } from '@/data'
import { daysUntil } from '@/core/dates'

export function sortAgenda(items: AgendaItem[]): AgendaItem[] {
  return [...items].sort(
    (a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '') || a.title.localeCompare(b.title),
  )
}

export function upcomingItems(items: AgendaItem[], today: ISODate, limit: number): AgendaItem[] {
  return sortAgenda(items.filter((i) => !i.done && i.date >= today)).slice(0, limit)
}

export type Urgency = 'overdue' | 'urgent' | 'normal'

export function urgencyOf(days: number, urgentDays: number): Urgency {
  if (days < 0) return 'overdue'
  if (days < urgentDays) return 'urgent'
  return 'normal'
}

export interface AgendaGroup {
  id: 'overdue' | 'today' | 'tomorrow' | 'week' | 'later'
  title: string
  items: AgendaItem[]
}

export function groupUpcoming(items: AgendaItem[], today: ISODate): AgendaGroup[] {
  const groups: AgendaGroup[] = [
    { id: 'overdue', title: 'Просрочено и ждут баллов', items: [] },
    { id: 'today', title: 'Сегодня', items: [] },
    { id: 'tomorrow', title: 'Завтра', items: [] },
    { id: 'week', title: 'На этой неделе', items: [] },
    { id: 'later', title: 'Позже', items: [] },
  ]
  const byId = Object.fromEntries(groups.map((g) => [g.id, g])) as Record<AgendaGroup['id'], AgendaGroup>

  for (const item of sortAgenda(items)) {
    if (item.done) continue
    const d = daysUntil(item.date, today)
    if (d < 0) byId.overdue.items.push(item)
    else if (d === 0) byId.today.items.push(item)
    else if (d === 1) byId.tomorrow.items.push(item)
    else if (d <= 7) byId.week.items.push(item)
    else byId.later.items.push(item)
  }
  return groups.filter((g) => g.items.length > 0)
}

export const EVENT_VISUALS: Record<StudyEventType, { icon: LucideIcon; accentClass: string }> = {
  deadline: { icon: Flag, accentClass: 'bg-chart-5/15 text-chart-5' },
  exam: { icon: GraduationCap, accentClass: 'bg-chart-2/15 text-chart-2' },
  coursework: { icon: FileText, accentClass: 'bg-chart-3/15 text-chart-3' },
  other: { icon: CalendarDays, accentClass: 'bg-muted text-muted-foreground' },
}
