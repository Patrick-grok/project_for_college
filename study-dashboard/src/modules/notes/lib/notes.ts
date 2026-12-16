import { format, parseISO } from 'date-fns'
import type { ID, ISODate, ISODateTime, Note } from '@/data'

export interface NoteFilter {
  query: string
  tag: string | null
  subjectId: ID | 'all' | 'none'
}

const normalize = (s: string) => s.toLowerCase().replaceAll('ё', 'е')

export function filterNotes(notes: Note[], filter: NoteFilter, subjectNames: Map<ID, string> = new Map()): Note[] {
  const words = normalize(filter.query).split(/\s+/).filter(Boolean)
  return notes.filter((n) => {
    if (filter.tag && !n.tags.includes(filter.tag)) return false
    if (filter.subjectId === 'none' && n.subjectId !== null) return false
    if (filter.subjectId !== 'all' && filter.subjectId !== 'none' && n.subjectId !== filter.subjectId) return false
    if (words.length === 0) return true
    const haystack = normalize(
      [n.title, n.content, n.tags.join(' '), n.subjectId ? subjectNames.get(n.subjectId) ?? '' : ''].join(' '),
    )
    return words.every((w) => haystack.includes(w))
  })
}

export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt))
}

export function collectTags(notes: Note[]): string[] {
  const counts = new Map<string, number>()
  for (const n of notes) for (const t of n.tags) counts.set(t, (counts.get(t) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t)
}

export function parseTags(input: string): string[] {
  const tags = input
    .split(/[,;\n]/)
    .map((t) => t.trim().replace(/^#/, '').toLowerCase())
    .filter(Boolean)
  return [...new Set(tags)]
}

export function noteLabel(note: Pick<Note, 'title' | 'content'>): string {
  return note.title || note.content.split('\n')[0]?.slice(0, 80) || 'Без заголовка'
}

export function toReminderISO(date: ISODate, time: string): ISODateTime {
  return new Date(`${date}T${time || '09:00'}`).toISOString()
}

export function fromReminderISO(iso: ISODateTime): { date: ISODate; time: string } {
  const d = parseISO(iso)
  return { date: format(d, 'yyyy-MM-dd'), time: format(d, 'HH:mm') }
}
