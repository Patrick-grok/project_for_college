import { useMemo } from 'react'
import { Link } from 'react-router'
import { addDays, format } from 'date-fns'
import { ArrowRight, CalendarCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { todayISO } from '@/core/dates'
import { useSettings } from '@/hooks/useSettings'
import { useAgenda } from '../hooks'
import { upcomingItems } from '../lib/agenda'
import { AgendaList } from '../components/AgendaList'

export function UpcomingWidget() {
  const { data: settings } = useSettings()
  const today = todayISO()
  const range = useMemo(() => ({ from: today, to: format(addDays(new Date(), 120), 'yyyy-MM-dd') }), [today])
  const { data: items } = useAgenda(range)
  const upcoming = items && settings ? upcomingItems(items, today, settings.upcomingCount) : null

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Ближайшие</CardTitle>
        <CardDescription>
          КТ, дедлайны и напоминания · меньше {settings?.urgentDays ?? 3} дн. — выделено
        </CardDescription>
        <CardAction>
          <Button asChild variant="ghost" size="sm">
            <Link to="/deadlines">
              Все <ArrowRight />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {!upcoming ? (
          <Skeleton className="h-40" />
        ) : upcoming.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
            <CalendarCheck className="size-6 text-muted-foreground" strokeWidth={1.5} />
            Ближайших сроков нет. Добавь КТ на странице предмета или событие в «Сроках».
          </div>
        ) : (
          <AgendaList items={upcoming} />
        )}
      </CardContent>
    </Card>
  )
}
