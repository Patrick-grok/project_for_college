import { ClipboardCheck } from 'lucide-react'
import type { AgendaProvider, AttentionItem, AttentionProvider } from '@/core/module'
import { formatDate } from '@/core/dates'
import { buildPerformance, formatPercent, formatScore } from './lib/performance'

export const subjectsAgendaProvider: AgendaProvider = {
  id: 'subjects',
  async getItems({ data, semester }, range) {
    const [subjects, cps] = await Promise.all([
      data.subjects.listBySemester(semester.id),
      data.controlPoints.listBySemester(semester.id),
    ])
    const names = new Map(subjects.map((s) => [s.id, s.name]))
    return cps
      .filter((cp) => cp.date >= range.from && cp.date <= range.to)
      .map((cp) => ({
        id: `cp-${cp.id}`,
        source: 'subjects',
        refId: cp.id,
        kindLabel: 'КТ',
        icon: ClipboardCheck,
        accentClass: 'bg-accent text-accent-foreground',
        title: cp.title,
        subtitle: `${names.get(cp.subjectId) ?? 'Предмет'} · ${
          cp.score === null ? `макс. ${formatScore(cp.maxScore)}` : `${formatScore(cp.score)} из ${formatScore(cp.maxScore)}`
        }`,
        date: cp.date,
        done: cp.score !== null,
        overdueLabel: 'внеси баллы',
        href: `/subjects/${cp.subjectId}`,
      }))
  },
}

export const subjectsAttentionProvider: AttentionProvider = {
  id: 'subjects',
  async getItems({ data, settings, semester, today }) {
    const [subjects, cps] = await Promise.all([
      data.subjects.listBySemester(semester.id),
      data.controlPoints.listBySemester(semester.id),
    ])
    const { rows } = buildPerformance(subjects, cps, settings, today)
    const items: AttentionItem[] = []

    for (const { subject, score, next, attendance, lowAttendance } of rows) {
      const href = `/subjects/${subject.id}`

      if (score.grade === 2 || score.grade === 3) {
        const hint =
          next?.status === 'possible' ? ` · до «${next.grade}» нужно ${next.needed} из ${formatScore(score.upcomingMax)}` : ''
        items.push({
          id: `grade-${subject.id}`,
          severity: score.grade === 2 ? 'danger' : 'warning',
          tag: `Оценка ${score.grade}`,
          title: subject.name,
          description: `${formatScore(score.earned)} из ${formatScore(score.available)} (${formatPercent(score.percent)})${hint}`,
          href,
        })
      }

      if (lowAttendance) {
        const missed = subject.attendance.total - subject.attendance.attended
        items.push({
          id: `attendance-${subject.id}`,
          severity: 'warning',
          tag: 'Пропуски',
          title: subject.name,
          description: `Посещаемость ${formatPercent(attendance)} · пропущено ${missed} из ${subject.attendance.total}`,
          href,
        })
      }

      for (const cp of score.missingScores) {
        items.push({
          id: `missing-${cp.id}`,
          severity: 'warning',
          tag: 'Внеси баллы',
          title: subject.name,
          description: `${cp.title} · ${formatDate(cp.date, 'd MMMM')} · пока считается как 0`,
          href,
        })
      }
    }

    return items.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'danger' ? -1 : 1))
  },
}
