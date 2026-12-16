import { Bell } from 'lucide-react'
import type { AgendaProvider } from '@/core/module'
import { fromReminderISO, noteLabel } from './lib/notes'

export const notesAgendaProvider: AgendaProvider = {
  id: 'notes',
  async getItems({ data, today }, range) {
    const notes = await data.notes.getAll()
    return notes
      .filter((n) => n.reminderAt)
      .map((n) => ({ note: n, ...fromReminderISO(n.reminderAt!) }))
      .filter(({ date }) => date >= range.from && date <= range.to)
      .map(({ note, date, time }) => ({
        id: `note-${note.id}`,
        source: 'notes',
        refId: note.id,
        kindLabel: 'Напоминание',
        icon: Bell,
        accentClass: 'bg-chart-4/15 text-chart-4',
        title: noteLabel(note),
        subtitle: note.title ? note.content.split('\n')[0]?.slice(0, 80) || undefined : undefined,
        date,
        time,
        done: date < today,
        href: `/notes?open=${note.id}`,
      }))
  },
}
