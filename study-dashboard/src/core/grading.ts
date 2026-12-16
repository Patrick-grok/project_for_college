import type { Attendance, ControlPoint, GradeThresholds, ISODate } from '@/data/types'

export type Grade = 2 | 3 | 4 | 5

export const GRADE_LABELS: Record<Grade, string> = {
  5: 'Отлично',
  4: 'Хорошо',
  3: 'Удовлетворительно',
  2: 'Неудовлетворительно',
}

export function isCounted(cp: Pick<ControlPoint, 'date' | 'score'>, today: ISODate): boolean {
  return cp.date <= today || cp.score !== null
}

export function isMissingScore(cp: Pick<ControlPoint, 'date' | 'score'>, today: ISODate): boolean {
  return cp.score === null && cp.date <= today
}

export function gradeFor(earned: number, available: number, t: GradeThresholds): Grade | null {
  if (available <= 0) return null
  const scaled = earned * 100
  if (scaled >= t[5] * available) return 5
  if (scaled >= t[4] * available) return 4
  if (scaled >= t[3] * available) return 3
  return 2
}

export interface SubjectScore {
  earned: number
  available: number
  percent: number | null
  grade: Grade | null
  missingScores: ControlPoint[]
  upcoming: ControlPoint[]
  upcomingMax: number
  totalMax: number
}

export function computeSubjectScore(
  controlPoints: ControlPoint[],
  thresholds: GradeThresholds,
  today: ISODate,
): SubjectScore {
  let earned = 0
  let available = 0
  let upcomingMax = 0
  let totalMax = 0
  const missingScores: ControlPoint[] = []
  const upcoming: ControlPoint[] = []

  for (const cp of controlPoints) {
    totalMax += cp.maxScore
    if (isCounted(cp, today)) {
      available += cp.maxScore
      earned += cp.score ?? 0
      if (isMissingScore(cp, today)) missingScores.push(cp)
    } else {
      upcoming.push(cp)
      upcomingMax += cp.maxScore
    }
  }

  return {
    earned,
    available,
    percent: available > 0 ? (earned / available) * 100 : null,
    grade: gradeFor(earned, available, thresholds),
    missingScores,
    upcoming,
    upcomingMax,
    totalMax,
  }
}

export type ForecastStatus =
  | 'achieved'
  | 'possible'
  | 'impossible'

export interface GradeForecast {
  grade: Grade
  threshold: number
  needed: number
  status: ForecastStatus
}

export function forecastGrade(
  score: SubjectScore,
  thresholds: GradeThresholds,
  target: Grade,
): GradeForecast {
  const threshold = target === 2 ? 0 : thresholds[target]
  const finalAvailable = score.available + score.upcomingMax
  const raw = (threshold * finalAvailable) / 100 - score.earned
  const needed = Math.max(0, Math.ceil(raw - 1e-9))

  let status: ForecastStatus
  if (needed <= 0) status = 'achieved'
  else if (needed > score.upcomingMax) status = 'impossible'
  else status = 'possible'

  return { grade: target, threshold, needed, status }
}

export function nextGradeForecast(
  score: SubjectScore,
  thresholds: GradeThresholds,
): GradeForecast | null {
  if (score.upcomingMax <= 0) return null
  const target: Grade | null = score.grade === null ? 5 : score.grade < 5 ? ((score.grade + 1) as Grade) : null
  return target ? forecastGrade(score, thresholds, target) : null
}

export function averageGrade(grades: Array<Grade | null>): number | null {
  const graded = grades.filter((g): g is Grade => g !== null)
  if (graded.length === 0) return null
  return Math.round((graded.reduce((a, b) => a + b, 0) / graded.length) * 100) / 100
}

export function attendancePercent(a: Attendance): number | null {
  return a.total > 0 ? (a.attended / a.total) * 100 : null
}

export function validateThresholds(t: GradeThresholds): string | null {
  const values = [t[3], t[4], t[5]]
  if (values.some((v) => !Number.isFinite(v))) return 'Введите числа'
  if (t[3] <= 0) return 'Порог «3» должен быть больше 0'
  if (t[5] > 100) return 'Порог «5» не может быть больше 100'
  if (!(t[3] < t[4] && t[4] < t[5])) return 'Пороги должны возрастать: «3» < «4» < «5»'
  return null
}
