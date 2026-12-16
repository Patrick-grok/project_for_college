import { describe, expect, it } from 'vitest'
import type { ControlPoint } from '@/data/types'
import {
  averageGrade,
  computeSubjectScore,
  forecastGrade,
  gradeFor,
  nextGradeForecast,
  validateThresholds,
} from './grading'

const T = { 5: 90, 4: 70, 3: 50 }
const TODAY = '2026-11-14'

function cp(date: string, maxScore: number, score: number | null): ControlPoint {
  return {
    id: `${date}-${maxScore}`,
    subjectId: 's1',
    title: 'КТ',
    date,
    maxScore,
    score,
    createdAt: '',
    updatedAt: '',
  }
}

describe('gradeFor', () => {
  it('нет доступных баллов → не оценено', () => {
    expect(gradeFor(0, 0, T)).toBeNull()
  })
  it('границы порогов включительно', () => {
    expect(gradeFor(18, 20, T)).toBe(5)
    expect(gradeFor(14, 20, T)).toBe(4)
    expect(gradeFor(10, 20, T)).toBe(3)
    expect(gradeFor(9, 20, T)).toBe(2)
  })
  it('нет ошибки округления на 7/10', () => {
    expect(gradeFor(7, 10, T)).toBe(4)
  })
})

describe('computeSubjectScore', () => {
  it('учитывает только КТ, срок которых наступил', () => {
    const s = computeSubjectScore(
      [cp('2026-10-01', 20, 18), cp('2026-11-14', 20, 16), cp('2026-12-01', 30, null)],
      T,
      TODAY,
    )
    expect(s.earned).toBe(34)
    expect(s.available).toBe(40)
    expect(s.percent).toBeCloseTo(85)
    expect(s.grade).toBe(4)
    expect(s.upcomingMax).toBe(30)
    expect(s.totalMax).toBe(70)
  })

  it('прошедшая КТ без баллов считается как 0 и попадает в напоминания', () => {
    const s = computeSubjectScore([cp('2026-10-01', 20, 20), cp('2026-11-01', 20, null)], T, TODAY)
    expect(s.available).toBe(40)
    expect(s.earned).toBe(20)
    expect(s.grade).toBe(3)
    expect(s.missingScores).toHaveLength(1)
  })

  it('досрочно сданная КТ (будущая дата, баллы есть) учитывается', () => {
    const s = computeSubjectScore([cp('2026-12-20', 10, 10)], T, TODAY)
    expect(s.available).toBe(10)
    expect(s.grade).toBe(5)
  })

  it('нет КТ → не оценено', () => {
    const s = computeSubjectScore([], T, TODAY)
    expect(s.grade).toBeNull()
    expect(s.percent).toBeNull()
  })
})

describe('forecastGrade (калькулятор)', () => {
  const score = computeSubjectScore(
    [cp('2026-10-01', 40, 30), cp('2026-12-01', 30, null), cp('2026-12-20', 30, null)],
    T,
    TODAY,
  )

  it('до «5» нужно 60 из 60', () => {
    expect(forecastGrade(score, T, 5)).toMatchObject({ needed: 60, status: 'possible' })
  })
  it('до «4» нужно 40 из 60', () => {
    expect(forecastGrade(score, T, 4)).toMatchObject({ needed: 40, status: 'possible' })
  })
  it('недостижимо, если нужно больше, чем осталось', () => {
    const bad = computeSubjectScore([cp('2026-10-01', 80, 40), cp('2026-12-01', 20, null)], T, TODAY)
    expect(forecastGrade(bad, T, 5).status).toBe('impossible')
  })
  it('уже обеспечено, если хватает текущих баллов', () => {
    const good = computeSubjectScore([cp('2026-10-01', 80, 80), cp('2026-12-01', 20, null)], T, TODAY)
    expect(forecastGrade(good, T, 4)).toMatchObject({ needed: 0, status: 'achieved' })
  })
  it('следующая оценка после «4» — «5»', () => {
    expect(nextGradeForecast(score, T)?.grade).toBe(5)
  })
})

describe('averageGrade', () => {
  it('игнорирует неоценённые предметы', () => {
    expect(averageGrade([5, 4, null, 4])).toBe(4.33)
    expect(averageGrade([null])).toBeNull()
  })
})

describe('validateThresholds', () => {
  it('принимает корректные и отклоняет некорректные', () => {
    expect(validateThresholds(T)).toBeNull()
    expect(validateThresholds({ 5: 70, 4: 70, 3: 50 })).not.toBeNull()
    expect(validateThresholds({ 5: 110, 4: 70, 3: 50 })).not.toBeNull()
  })
})
