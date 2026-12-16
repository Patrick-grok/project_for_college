import { Link } from 'react-router'
import { ArrowRight, Bell, Pin, Plus, StickyNote } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, todayISO } from '@/core/dates'
import { useNotes } from '../hooks'
import { fromReminderISO, noteLabel } from '../lib/notes'

const RECENT = 4

export function RecentNotesWidget() {
  const { data: notes } = useNotes()
  const today = todayISO()

  if (!notes) return <Skeleton className="h-full min-h-48 rounded-2xl" />

  const reminders = notes
    .filter((n) => n.reminderAt)
    .map((n) => ({ note: n, ...fromReminderISO(n.reminderAt!) }))
    .filter((r) => r.date >= today)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 2)
  const recent = notes.slice(0, RECENT)

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Заметки</CardTitle>
        <CardDescription>Закреплённые и последние</CardDescription>
        <CardAction>
          <Button asChild variant="ghost" size="sm">
            <Link to="/notes">
              Все <ArrowRight />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {reminders.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {reminders.map(({ note, date, time }) => (
              <li key={note.id}>
                <Link
                  to={`/notes?open=${note.id}`}
                  className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm transition-colors hover:bg-accent"
                >
                  <Bell className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate font-medium">{noteLabel(note)}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {date === today ? 'сегодня' : formatDate(date, 'd MMM')}, {time}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {recent.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-4 text-center text-sm text-muted-foreground">
            <StickyNote className="size-6 text-muted-foreground" strokeWidth={1.5} />
            Заметок пока нет
            <Button asChild size="sm" variant="secondary">
              <Link to="/notes">
                <Plus /> Создать
              </Link>
            </Button>
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-border/60">
            {recent.map((n) => (
              <li key={n.id}>
                <Link to={`/notes?open=${n.id}`} className="group flex flex-col gap-0.5 py-2.5">
                  <span className="flex items-center gap-1.5 text-sm font-medium transition-colors group-hover:text-primary">
                    {n.pinned && <Pin className="size-3.5 shrink-0 text-muted-foreground" />}
                    <span className="truncate">{noteLabel(n)}</span>
                  </span>
                  {n.title && n.content && <span className="line-clamp-1 text-xs text-muted-foreground">{n.content}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
