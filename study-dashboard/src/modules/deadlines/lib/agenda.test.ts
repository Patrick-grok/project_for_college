import { describe, expect, it } from 'vitest'
import { Flag } from 'lucide-react'
import type { AgendaItem } from '@/core/module'
import { groupUpcoming, sortAgenda, upcomingItems, urgencyOf } from './agenda'

const TODAY = '2026-11-14'

const item = (id: string, date: string, extra: Partial<AgendaItem> = {}): AgendaItem => ({
  id,
  source: 'test',
  refId: id,
  kindLabel: 'Дедлайн',
  icon: Flag,
  accentClass: '',
  title: id,
  date,
  done: false,
  ...extra,
})

describe('urgencyOf', () => {
  it('меньше 3 дней — срочно', () => {
    expect(urgencyOf(-1, 3)).toBe('overdue')
    expect(urgencyOf(0, 3)).toBe('urgent')
    expect(urgencyOf(2, 3)).toBe('urgent')
    expect(urgencyOf(3, 3)).toBe('normal')
  })
})

describe('sortAgenda', () => {
  it('по дате, внутри дня — сначала без времени', () => {
    const sorted = sortAgenda([
      item('b', '2026-11-15', { time: '10:00' }),
      item('c', '2026-11-16'),
      item('a', '2026-11-15'),
    ])
    expect(sorted.map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })
})

describe('groupUpcoming', () => {
  it('раскладывает по группам и пропускает выполненные', () => {
    const groups = groupUpcoming(
      [
        item('overdue', '2026-11-10'),
        item('today', '2026-11-14'),
        item('tomorrow', '2026-11-15'),
        item('week', '2026-11-21'),
        item('later', '2026-11-22'),
        item('done', '2026-11-16', { done: true }),
      ],
      TODAY,
    )
    expect(groups.map((g) => [g.id, g.items.map((i) => i.id)])).toEqual([
      ['overdue', ['overdue']],
      ['today', ['today']],
      ['tomorrow', ['tomorrow']],
      ['week', ['week']],
      ['later', ['later']],
    ])
  })
})

describe('upcomingItems', () => {
  it('только будущие невыполненные, не больше limit', () => {
    const list = upcomingItems(
      [item('past', '2026-11-01'), item('x', '2026-11-20'), item('y', '2026-11-14'), item('z', '2026-12-01'), item('d', '2026-11-15', { done: true })],
      TODAY,
      2,
    )
    expect(list.map((i) => i.id)).toEqual(['y', 'x'])
  })
})
