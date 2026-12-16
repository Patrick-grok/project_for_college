import { Bell, BookOpen, Pin, PinOff } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { Note } from '@/data'
import { formatDate, todayISO } from '@/core/dates'
import { cn } from '@/lib/utils'
import { useTogglePin } from '../hooks'
import { fromReminderISO } from '../lib/notes'

interface Props {
  note: Note
  subjectName?: string
  onOpen: () => void
  onTagClick: (tag: string) => void
}

export function NoteCard({ note, subjectName, onOpen, onTagClick }: Props) {
  const togglePin = useTogglePin()
  const reminder = note.reminderAt ? fromReminderISO(note.reminderAt) : null
  const reminderPast = reminder && reminder.date < todayISO()

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())}
      className={cn(
        'group card-hover relative cursor-pointer gap-3 py-4 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none',
        note.pinned && 'ring-1 ring-primary/40',
      )}
    >
      <div className="flex items-start gap-2 px-4">
        <h3 className={cn('min-w-0 flex-1 leading-snug font-semibold', !note.title && 'text-muted-foreground italic')}>
          {note.title || 'Без заголовка'}
        </h3>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={note.pinned ? 'Открепить' : 'Закрепить'}
          onClick={(e) => {
            e.stopPropagation()
            togglePin.mutate(note)
          }}
          className={cn(
            '-mt-1 -mr-1 shrink-0',
            note.pinned ? 'text-primary' : 'text-muted-foreground opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100',
          )}
        >
          {note.pinned ? <PinOff /> : <Pin />}
        </Button>
      </div>

      {note.content && (
        <p className="line-clamp-6 px-4 text-sm whitespace-pre-wrap text-muted-foreground">{note.content}</p>
      )}

      {(subjectName || reminder || note.tags.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 px-4 text-xs">
          {subjectName && (
            <span className="flex max-w-full items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-accent-foreground">
              <BookOpen className="size-3 shrink-0" />
              <span className="truncate">{subjectName}</span>
            </span>
          )}
          {reminder && (
            <span
              className={cn(
                'flex items-center gap-1 rounded-full px-2 py-0.5',
                reminderPast ? 'bg-muted text-muted-foreground line-through' : 'bg-muted text-foreground',
              )}
            >
              <Bell className="size-3" /> {formatDate(reminder.date, 'd MMM')}, {reminder.time}
            </span>
          )}
          {note.tags.map((t) => (
            <button
              key={t}
              onClick={(e) => {
                e.stopPropagation()
                onTagClick(t)
              }}
              className="cursor-pointer rounded-full bg-muted px-2 py-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              #{t}
            </button>
          ))}
        </div>
      )}

      <div className="px-4 text-[11px] text-muted-foreground/70">изменено {formatDate(note.updatedAt, 'd MMM, HH:mm')}</div>
    </Card>
  )
}
