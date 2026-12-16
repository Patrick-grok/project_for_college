import { useMemo, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { ru } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { AgendaItem } from '@/core/module'
import { formatDate, todayISO } from '@/core/dates'
import { cn } from '@/lib/utils'
import { useAgenda } from '../hooks'
import { AgendaList } from './AgendaList'
import { EventFormDialog } from './EventFormDialog'

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const iso = (d: Date) => format(d, 'yyyy-MM-dd')

export function CalendarMonth() {
  const today = todayISO()
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const [selected, setSelected] = useState(today)
  const [addOpen, setAddOpen] = useState(false)

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(month, { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
      }),
    [month],
  )
  const range = { from: iso(days[0]), to: iso(days[days.length - 1]) }
  const { data: items } = useAgenda(range)

  const byDate = useMemo(() => {
    const map = new Map<string, AgendaItem[]>()
    for (const item of items ?? []) map.set(item.date, [...(map.get(item.date) ?? []), item])
    return map
  }, [items])

  const selectedItems = byDate.get(selected) ?? []
  const goTo = (m: Date) => setMonth(startOfMonth(m))

  return (
    <div className="grid grid-cols-1 gap-section lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Card>
        <CardHeader className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg capitalize">{format(month, 'LLLL yyyy', { locale: ru })}</CardTitle>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" aria-label="Предыдущий месяц" onClick={() => goTo(addMonths(month, -1))}>
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                goTo(new Date())
                setSelected(today)
              }}
            >
              Сегодня
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Следующий месяц" onClick={() => goTo(addMonths(month, 1))}>
              <ChevronRight />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-1">
            {WEEKDAYS.map((d, i) => (
              <div key={d} className={cn('pb-1 text-center text-xs font-medium text-muted-foreground', i >= 5 && 'opacity-60')}>
                {d}
              </div>
            ))}

            {!items
              ? Array.from({ length: days.length }, (_, i) => <Skeleton key={i} className="aspect-square rounded-xl sm:aspect-auto sm:h-24" />)
              : days.map((day) => {
                  const key = iso(day)
                  const dayItems = byDate.get(key) ?? []
                  const inMonth = isSameMonth(day, month)
                  const isToday = key === today
                  const isSelected = key === selected
                  const pending = dayItems.filter((i) => !i.done)
                  return (
                    <button
                      key={key}
                      onClick={() => setSelected(key)}
                      onDoubleClick={() => {
                        setSelected(key)
                        setAddOpen(true)
                      }}
                      aria-label={`${formatDate(key, 'd MMMM')}: событий ${dayItems.length}`}
                      aria-pressed={isSelected}
                      className={cn(
                        'flex aspect-square cursor-pointer flex-col items-stretch gap-1 overflow-hidden rounded-xl p-1 text-left transition-[background-color,opacity,box-shadow] duration-150 sm:aspect-auto sm:h-24 sm:p-1.5',
                        inMonth ? 'bg-muted/40 hover:bg-muted' : 'opacity-40 hover:opacity-70',
                        isSelected && 'bg-accent ring-2 ring-primary hover:bg-accent',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-6 items-center justify-center self-center rounded-full text-xs font-medium sm:self-start',
                          isToday && 'bg-primary font-semibold text-primary-foreground',
                        )}
                      >
                        {format(day, 'd')}
                      </span>

                      <span className="flex flex-wrap justify-center gap-0.5 sm:hidden">
                        {dayItems.slice(0, 4).map((i) => (
                          <span key={i.id} className={cn('size-1.5 rounded-full', i.done ? 'bg-muted-foreground/40' : 'bg-primary')} />
                        ))}
                      </span>

                      <span className="hidden min-w-0 flex-col gap-0.5 sm:flex">
                        {dayItems.slice(0, 2).map((i) => (
                          <span
                            key={i.id}
                            className={cn('truncate rounded-md px-1.5 py-0.5 text-[11px] font-medium', i.accentClass, i.done && 'line-through opacity-60')}
                          >
                            {i.title}
                          </span>
                        ))}
                        {dayItems.length > 2 && <span className="px-1.5 text-[11px] text-muted-foreground">+{dayItems.length - 2}</span>}
                      </span>
                      {pending.length > 0 && <span className="sr-only">невыполненных: {pending.length}</span>}
                    </button>
                  )
                })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Нажми на день, чтобы увидеть его события; «+» — добавить событие на эту дату.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex items-center justify-between gap-2">
          <CardTitle className="first-letter:uppercase">{formatDate(selected, 'EEEE, d MMMM')}</CardTitle>
          <Button size="icon-sm" aria-label="Добавить событие на этот день" onClick={() => setAddOpen(true)}>
            <Plus />
          </Button>
        </CardHeader>
        <CardContent>
          {selectedItems.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">В этот день ничего нет</p>
          ) : (
            <AgendaList items={selectedItems} showDate={false} />
          )}
        </CardContent>
      </Card>

      <EventFormDialog open={addOpen} onOpenChange={setAddOpen} defaultDate={selected} />
    </div>
  )
}
