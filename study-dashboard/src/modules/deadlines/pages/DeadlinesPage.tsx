import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { addDays, format, parseISO } from 'date-fns'
import { CalendarCheck, ChevronDown, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { Reveal } from '@/components/common/Reveal'
import { todayISO } from '@/core/dates'
import { useActiveSemester } from '@/hooks/useSettings'
import { cn } from '@/lib/utils'
import { useAgenda } from '../hooks'
import { groupUpcoming, sortAgenda } from '../lib/agenda'
import { AgendaList } from '../components/AgendaList'
import { CalendarMonth } from '../components/CalendarMonth'
import { EventFormDialog } from '../components/EventFormDialog'

const shift = (date: string, days: number) => format(addDays(parseISO(date), days), 'yyyy-MM-dd')

function AgendaListView() {
  const { semester } = useActiveSemester()
  const today = todayISO()
  const [showDone, setShowDone] = useState(false)

  const range = useMemo(() => {
    if (!semester) return null
    const from = [semester.startDate, shift(today, -180)].sort()[0]
    const to = [semester.endDate, shift(today, 365)].sort()[1]
    return { from, to }
  }, [semester, today])

  const { data: items } = useAgenda(range)
  if (!items) return <Skeleton className="h-64 rounded-2xl" />

  const groups = groupUpcoming(items, today)
  const done = sortAgenda(items.filter((i) => i.done)).reverse()

  if (groups.length === 0 && done.length === 0) {
    return (
      <EmptyState
        icon={CalendarCheck}
        title="Пока пусто"
        description="Добавь событие или КТ на странице предмета — они появятся здесь"
      />
    )
  }

  return (
    <div className="flex flex-col gap-section">
      {groups.length === 0 && (
        <p className="rounded-xl bg-grade-5-soft p-4 text-sm">Все сроки закрыты, просроченного нет</p>
      )}
      {groups.map((g, i) => (
        <Reveal key={g.id} index={i}>
          <Card className={cn(g.id === 'overdue' && 'ring-1 ring-grade-2/30')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {g.title}
                <span className="text-sm font-normal text-muted-foreground">{g.items.length}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AgendaList items={g.items} />
            </CardContent>
          </Card>
        </Reveal>
      ))}

      {done.length > 0 && (
        <div>
          <Button variant="ghost" onClick={() => setShowDone(!showDone)} className="text-muted-foreground">
            <ChevronDown className={cn('transition-transform duration-200', showDone && 'rotate-180')} />
            Выполненные и сданные ({done.length})
          </Button>
          {showDone && (
            <Card className="mt-2">
              <CardContent>
                <AgendaList items={done} />
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}

export function DeadlinesPage() {
  const { semester } = useActiveSemester()
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'calendar' ? 'calendar' : 'list'

  return (
    <>
      <PageHeader
        title="Сроки"
        description={semester ? `КТ и события · ${semester.name}` : undefined}
        actions={
          <EventFormDialog
            trigger={
              <Button>
                <Plus /> Событие
              </Button>
            }
          />
        }
      />
      <Tabs value={view} onValueChange={(v) => setParams({ view: v }, { replace: true })}>
        <TabsList>
          <TabsTrigger value="list">Список</TabsTrigger>
          <TabsTrigger value="calendar">Календарь</TabsTrigger>
        </TabsList>
        <TabsContent value="list" className="mt-3">
          <AgendaListView />
        </TabsContent>
        <TabsContent value="calendar" className="mt-3">
          <CalendarMonth />
        </TabsContent>
      </Tabs>
    </>
  )
}
