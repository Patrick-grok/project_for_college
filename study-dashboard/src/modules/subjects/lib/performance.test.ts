import { describe, expect, it } from 'vitest'
import type { ControlPoint, Settings, Subject } from '@/data/types'
import { DEFAULT_SETTINGS } from '@/data/types'
import { buildPerformance, cumulativeTimeline } from './performance'

const settings: Settings = { ...DEFAULT_SETTINGS, activeSemesterId: 'sem' }
const TODAY = '2026-11-14'

const subject = (id: string, attended = 0, total = 0): Subject => ({
  id,
  semesterId: 'sem',
  name: id,
  teachers: [],
  controlType: null,
  attendance: { attended, total },
  order: 0,
  createdAt: '',
  updatedAt: '',
})

const cp = (subjectId: string, date: string, maxScore: number, score: number | null): ControlPoint => ({
  id: `${subjectId}-${date}`,
  subjectId,
  title: date,
  date,
  maxScore,
  score,
  createdAt: '',
  updatedAt: '',
})

describe('buildPerformance', () => {
  it('считает средний балл, посещаемость и пороги', () => {
    const p = buildPerformance(
      [subject('a', 9, 10), subject('b', 7, 10), subject('c')],
      [cp('a', '2026-10-01', 20, 19), cp('b', '2026-10-01', 20, 13)],
      settings,
      TODAY,
    )
    expect(p.rows.map((r) => r.score.grade)).toEqual([5, 3, null])
    expect(p.averageGrade).toBe(4)
    expect(p.gradedCount).toBe(2)
    expect(p.attendance).toBe(80)
    expect(p.rows[1].lowAttendance).toBe(true)
    expect(p.rows[2].attendance).toBeNull()
  })
})

describe('cumulativeTimeline', () => {
  it('накопленный процент и одна точка на день', () => {
    const points = cumulativeTimeline(
      [cp('a', '2026-10-01', 10, 10), cp('a', '2026-10-01', 10, 0), cp('a', '2026-11-01', 20, 20), cp('a', '2026-12-01', 20, null)],
      TODAY,
    )
    expect(points.map((p) => [p.date, p.percent])).toEqual([
      ['2026-10-01', 50],
      ['2026-11-01', 75],
    ])
  })
})
