import { Link } from 'react-router'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { GradeBadge } from '@/components/common/GradeBadge'
import type { Grade } from '@/core/grading'
import { usePerformance } from '../hooks'
import { formatPercent } from '../lib/performance'

export function AverageGradeWidget() {
  const { performance } = usePerformance()
  if (!performance) return <Skeleton className="h-full min-h-40 rounded-2xl" />

  const counts = ([5, 4, 3, 2] as Grade[]).map((g) => ({
    grade: g,
    count: performance.rows.filter((r) => r.score.grade === g).length,
  }))
  const avg = performance.averageGrade

  return (
    <Link to="/subjects" className="block h-full rounded-2xl">
      <Card className="card-hover h-full">
        <CardHeader>
          <CardTitle>Средний балл</CardTitle>
          <CardDescription>
            Оценено {performance.gradedCount} из {performance.rows.length}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col gap-5">
          {avg === null ? (
            <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
              Появится, когда пройдёт первая КТ и будут внесены баллы
            </p>
          ) : (
            <div className="flex items-baseline gap-3">
              <span className="text-[56px] leading-none font-medium tracking-[-0.03em] text-primary tabular-nums">
                {avg.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
              </span>
              <span className="text-sm text-muted-foreground tabular-nums">
                {formatPercent(performance.averagePercent)} от доступных баллов
              </span>
            </div>
          )}

          <div className="mt-auto grid grid-cols-4 gap-2">
            {counts.map((c) => (
              <div key={c.grade} className="flex items-center gap-2">
                <GradeBadge grade={c.grade} size="md" />
                <span className={c.count ? 'text-sm tabular-nums' : 'text-sm text-muted-foreground tabular-nums'}>
                  {c.count}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
