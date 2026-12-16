import { describe, expect, it } from 'vitest'
import type { Note } from '@/data/types'
import { collectTags, filterNotes, fromReminderISO, parseTags, sortNotes, toReminderISO } from './notes'

const note = (id: string, extra: Partial<Note> = {}): Note => ({
  id,
  title: id,
  content: '',
  subjectId: null,
  tags: [],
  pinned: false,
  reminderAt: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  ...extra,
})

const all = { query: '', tag: null, subjectId: 'all' as const }

describe('filterNotes', () => {
  const notes = [
    note('a', { title: 'Формулы', content: 'Ещё раз про O(n log n)', tags: ['алгоритмы'], subjectId: 's1' }),
    note('b', { title: 'Купить тетрадь', tags: ['личное'] }),
    note('c', { title: 'Хуки', content: 'useEffect и useMemo', subjectId: 's2' }),
  ]
  const names = new Map([
    ['s1', 'Алгоритмы и структуры данных'],
    ['s2', 'React'],
  ])

  it('ищет по тексту без учёта регистра и «ё»', () => {
    expect(filterNotes(notes, { ...all, query: 'ЕЩЕ' }).map((n) => n.id)).toEqual(['a'])
  })
  it('все слова запроса должны встретиться', () => {
    expect(filterNotes(notes, { ...all, query: 'хуки usememo' }).map((n) => n.id)).toEqual(['c'])
    expect(filterNotes(notes, { ...all, query: 'хуки тетрадь' })).toEqual([])
  })
  it('ищет по названию предмета', () => {
    expect(filterNotes(notes, { ...all, query: 'react' }, names).map((n) => n.id)).toEqual(['c'])
  })
  it('фильтр по тегу и предмету', () => {
    expect(filterNotes(notes, { ...all, tag: 'личное' }).map((n) => n.id)).toEqual(['b'])
    expect(filterNotes(notes, { ...all, subjectId: 'none' }).map((n) => n.id)).toEqual(['b'])
    expect(filterNotes(notes, { ...all, subjectId: 's2' }).map((n) => n.id)).toEqual(['c'])
  })
})

describe('sortNotes', () => {
  it('закреплённые сверху, затем свежие', () => {
    const sorted = sortNotes([
      note('old', { updatedAt: '2026-10-01T00:00:00Z' }),
      note('new', { updatedAt: '2026-11-10T00:00:00Z' }),
      note('pinned', { pinned: true, updatedAt: '2026-09-01T00:00:00Z' }),
    ])
    expect(sorted.map((n) => n.id)).toEqual(['pinned', 'new', 'old'])
  })
})

describe('теги', () => {
  it('parseTags чистит и убирает повторы', () => {
    expect(parseTags('Экзамен, #лаба ,экзамен;; важное')).toEqual(['экзамен', 'лаба', 'важное'])
  })
  it('collectTags сортирует по популярности', () => {
    expect(collectTags([note('1', { tags: ['b', 'a'] }), note('2', { tags: ['a'] })])).toEqual(['a', 'b'])
  })
})

describe('напоминания', () => {
  it('местное время туда и обратно не сдвигается', () => {
    expect(fromReminderISO(toReminderISO('2026-11-20', '18:30'))).toEqual({ date: '2026-11-20', time: '18:30' })
  })
})
