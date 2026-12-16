import { useEffect, useState } from 'react'
import { CircleAlert, ClipboardList, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { parseNumber } from '@/components/common/FormField'
import { daysUntil, formatDate, relativeDays, todayISO } from '@/core/dates'
import { isCounted, isMissingScore } from '@/core/grading'
import type { ControlPoint, ID } from '@/data'
import { cn } from '@/lib/utils'
import { useDeleteControlPoint, useSetScore } from '../hooks'
import { formatScore } from '../lib/performance'
import { ControlPointFormDialog } from './ControlPointFormDialog'

function QuickScoreInput({ cp, highlight }: { cp: ControlPoint; highlight: boolean }) {
  const setScore = useSetScore()
  const [value, setValue] = useState(cp.score?.toString() ?? '')

  useEffect(() => setValue(cp.score?.toString() ?? ''), [cp.score])

  function commit() {
    const n = parseNumber(value)
    if (n === cp.score) return
    if (n !== null && (Number.isNaN(n) || n < 0 || n > cp.maxScore)) {
      toast.error(`Баллы должны быть от 0 до ${formatScore(cp.maxScore)}`)
      setValue(cp.score?.toString() ?? '')
      return
    }
    setScore.mutate({ id: cp.id, score: n })
  }

  return (
    <Input
      aria-label={`Баллы за «${cp.title}»`}
      inputMode="decimal"
      placeholder="—"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      className={cn('h-9 w-16 text-center font-semibold', highlight && 'border-grade-3 ring-2 ring-grade-3/25')}
    />
  )
}

export function ControlPointList({ subjectId, controlPoints }: { subjectId: ID; controlPoints: ControlPoint[] }) {
  const remove = useDeleteControlPoint()
  const today = todayISO()
  const totalMax = controlPoints.reduce((s, cp) => s + cp.maxScore, 0)

  const addButton = (
    <ControlPointFormDialog
      subjectId={subjectId}
      otherMaxSum={totalMax}
      trigger={
        <Button size="sm">
          <Plus /> КТ
        </Button>
      }
    />
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Контрольные точки</CardTitle>
        <CardDescription>
          Распределено {formatScore(totalMax)} из 100 баллов. Баллы вводи прямо в поле справа.
        </CardDescription>
        <CardAction>{addButton}</CardAction>
      </CardHeader>
      <CardContent>
        {controlPoints.length === 0 ? (
          <EmptyState icon={ClipboardList} title="КТ ещё нет" description="Добавь контрольные точки с датами и максимальными баллами" />
        ) : (
          <ul className="-my-2 divide-y divide-border/60">
            {controlPoints.map((cp) => {
              const missing = isMissingScore(cp, today)
              const future = !isCounted(cp, today)
              const days = daysUntil(cp.date, today)
              return (
                <li key={cp.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{cp.title}</div>
                    <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                      <span>{formatDate(cp.date, 'd MMM')}</span>
                      {future && <span className="text-primary">· {relativeDays(days)}</span>}
                      {missing && (
                        <span className="flex items-center gap-1 font-medium text-grade-3">
                          <CircleAlert className="size-3.5" /> внеси баллы
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-sm">
                    <QuickScoreInput cp={cp} highlight={missing} />
                    <span className="w-10 text-muted-foreground">/ {formatScore(cp.maxScore)}</span>
                  </div>

                  <div className="flex">
                    <ControlPointFormDialog
                      subjectId={subjectId}
                      controlPoint={cp}
                      otherMaxSum={totalMax - cp.maxScore}
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label="Редактировать КТ">
                          <Pencil />
                        </Button>
                      }
                    />
                    <ConfirmDialog
                      title={`Удалить «${cp.title}»?`}
                      description="Баллы за эту КТ перестанут учитываться"
                      confirmLabel="Удалить"
                      destructive
                      onConfirm={() => remove.mutate(cp.id)}
                      trigger={
                        <Button variant="ghost" size="icon-sm" aria-label="Удалить КТ" className="text-muted-foreground hover:text-destructive">
                          <Trash2 />
                        </Button>
                      }
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
