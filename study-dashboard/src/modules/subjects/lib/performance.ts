import type { ControlPoint, ISODate, Settings, Subject } from '@/data'
import {
  attendancePercent,
  averageGrade,
  computeSubjectScore,
  nextGradeForecast,
  type GradeForecast,
  type SubjectScore,
} from '@/core/grading'

export interface SubjectPerformance {
  subject: Subject
  controlPoints: ControlPoint[]
  score: SubjectScore
  next: GradeForecast | null
  attendance: number | null
  lowAttendance: boolean
}

export interface SemesterPerformance {
  rows: SubjectPerformance[]
  averageGrade: number | null
  averagePercent: number | null
  gradedCount: number
  attendance: number | null
}

export function buildPerformance(
  subjects: Subject[],
  controlPoints: ControlPoint[],
  settings: Settings,
  today: ISODate,
): SemesterPerformance {
  const bySubject = new Map<string, ControlPoint[]>()
  for (const cp of controlPoints) {
    const list = bySubject.get(cp.subjectId) ?? []
    list.push(cp)
    bySubject.set(cp.subjectId, list)
  }

  const rows = subjects.map((subject): SubjectPerformance => {
    const cps = (bySubject.get(subject.id) ?? []).sort((a, b) => a.date.localeCompare(b.date))
    const score = computeSubjectScore(cps, settings.gradeThresholds, today)
    const attendance = attendancePercent(subject.attendance)
    return {
      subject,
      controlPoints: cps,
      score,
      next: nextGradeForecast(score, settings.gradeThresholds),
      attendance,
      lowAttendance: attendance !== null && attendance < settings.attendanceWarnPercent,
    }
  })

  const graded = rows.filter((r) => r.score.percent !== null)
  const attended = subjects.reduce((s, x) => s + x.attendance.attended, 0)
  const total = subjects.reduce((s, x) => s + x.attendance.total, 0)

  return {
    rows,
    averageGrade: averageGrade(rows.map((r) => r.score.grade)),
    averagePercent: graded.length
      ? graded.reduce((s, r) => s + (r.score.percent ?? 0), 0) / graded.length
      : null,
    gradedCount: graded.length,
    attendance: total > 0 ? (attended / total) * 100 : null,
  }
}

export function formatPercent(value: number | null, digits = 0): string {
  if (value === null) return '—'
  return `${value.toLocaleString('ru-RU', { maximumFractionDigits: digits })}%`
}

export function formatScore(value: number): string {
  return value.toLocaleString('ru-RU', { maximumFractionDigits: 2 })
}

export function cumulativeTimeline(cps: ControlPoint[], today: ISODate) {
  const counted = cps
    .filter((cp) => cp.date <= today || cp.score !== null)
    .sort((a, b) => a.date.localeCompare(b.date))
  const points: Array<{ date: ISODate; percent: number; title: string }> = []
  let earned = 0
  let available = 0
  for (const cp of counted) {
    earned += cp.score ?? 0
    available += cp.maxScore
    if (available === 0) continue
    const point = { date: cp.date, percent: (earned / available) * 100, title: cp.title }
    if (points.at(-1)?.date === cp.date) points[points.length - 1] = point
    else points.push(point)
  }
  return points
}
