import { Minus, UserCheck, UserX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Subject } from '@/data'
import { attendancePercent } from '@/core/grading'
import { cn } from '@/lib/utils'
import { useUpdateSubject } from '../hooks'
import { formatPercent } from '../lib/performance'

export function AttendanceCard({ subject, warnPercent }: { subject: Subject; warnPercent: number }) {
  const update = useUpdateSubject('')
  const { attended, total } = subject.attendance
  const percent = attendancePercent(subject.attendance)
  const low = percent !== null && percent < warnPercent
  const missed = total - attended

  const set = (a: number, t: number) =>
    update.mutate({ id: subject.id, patch: { attendance: { attended: a, total: t } } })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Посещаемость</CardTitle>
        <CardDescription>Отмечай каждое занятие одной кнопкой</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-end justify-between">
          <div>
            <div className={cn('text-[32px] leading-none font-medium tabular-nums', low && 'text-grade-3')}>{formatPercent(percent)}</div>
            <div className="text-sm text-muted-foreground">
              {attended} из {total} · пропусков: {missed}
            </div>
          </div>
          {low && <span className="rounded-full bg-grade-3-soft px-2.5 py-1 text-xs font-medium text-grade-3">ниже {warnPercent}%</span>}
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={cn('h-full rounded-full', low ? 'bg-grade-3' : 'bg-grade-5')}
            style={{ width: `${percent ?? 0}%` }}
          />
        </div>

        <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <Button variant="secondary" onClick={() => set(attended + 1, total + 1)}>
            <UserCheck /> Был
          </Button>
          <Button variant="secondary" onClick={() => set(attended, total + 1)}>
            <UserX /> Пропуск
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Убрать последнее занятие"
            disabled={total === 0}
            onClick={() => (missed > 0 ? set(attended, total - 1) : set(attended - 1, total - 1))}
          >
            <Minus />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
