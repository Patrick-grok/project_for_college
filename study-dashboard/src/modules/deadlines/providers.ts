import type { AgendaProvider, AttentionProvider } from '@/core/module'
import { STUDY_EVENT_TYPE_LABELS } from '@/data'
import { formatDate, relativeDays, daysUntil } from '@/core/dates'
import { EVENT_VISUALS } from './lib/agenda'

export const eventsAgendaProvider: AgendaProvider = {
  id: 'deadlines',
  async getItems({ data, semester }, range) {
    const [events, subjects] = await Promise.all([
      data.events.listBySemester(semester.id),
      data.subjects.listBySemester(semester.id),
    ])
    const names = new Map(subjects.map((s) => [s.id, s.name]))
    return events
      .filter((e) => e.date >= range.from && e.date <= range.to)
      .map((e) => ({
        id: `event-${e.id}`,
        source: 'deadlines',
        refId: e.id,
        kindLabel: STUDY_EVENT_TYPE_LABELS[e.type],
        ...EVENT_VISUALS[e.type],
        title: e.title,
        subtitle: [e.subjectId ? names.get(e.subjectId) : null, e.description].filter(Boolean).join(' · ') || undefined,
        date: e.date,
        time: e.time,
        done: e.done,
      }))
  },
}

export const eventsAttentionProvider: AttentionProvider = {
  id: 'deadlines',
  async getItems({ data, semester, today }) {
    const events = await data.events.listBySemester(semester.id)
    return events
      .filter((e) => !e.done && e.date < today)
      .map((e) => ({
        id: `overdue-${e.id}`,
        severity: 'danger' as const,
        tag: 'Просрочено',
        title: e.title,
        description: `${STUDY_EVENT_TYPE_LABELS[e.type]} · ${formatDate(e.date, 'd MMMM')} (${relativeDays(daysUntil(e.date, today))}) · отметь выполненным или перенеси`,
        href: '/deadlines',
      }))
  },
}
