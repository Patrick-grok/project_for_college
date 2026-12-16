import { Calculator, Check, X } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { GradeBadge } from '@/components/common/GradeBadge'
import { forecastGrade, type Grade, type SubjectScore } from '@/core/grading'
import { plural } from '@/core/dates'
import type { GradeThresholds } from '@/data'
import { cn } from '@/lib/utils'
import { formatScore } from '../lib/performance'

const TARGETS: Grade[] = [5, 4, 3]

export function GradeCalculator({ score, thresholds }: { score: SubjectScore; thresholds: GradeThresholds }) {
  const remaining = score.upcomingMax
  const nextGrade = score.grade === null ? 5 : score.grade < 5 ? score.grade + 1 : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="size-4 text-muted-foreground" /> Калькулятор
        </CardTitle>
        <CardDescription>
          {remaining > 0
            ? `Впереди КТ на ${formatScore(remaining)} ${plural(remaining, ['балл', 'балла', 'баллов'])} (${score.upcoming.length} шт.). Сколько нужно набрать на них:`
            : 'Будущих КТ нет — добавь КТ с датой в будущем, чтобы посчитать прогноз'}
        </CardDescription>
      </CardHeader>
      {remaining > 0 && (
        <CardContent className="flex flex-col gap-2">
          {TARGETS.map((g) => {
            const f = forecastGrade(score, thresholds, g)
            const isNext = g === nextGrade
            return (
              <div
                key={g}
                className={cn(
                  'flex items-center gap-3 rounded-xl p-3 transition-colors',
                  isNext ? 'bg-accent ring-1 ring-primary/30' : 'bg-muted/50',
                )}
              >
                <GradeBadge grade={g} />
                <div className="min-w-0 flex-1 text-sm">
                  {f.status === 'possible' && (
                    <>
                      нужно <b className="text-base">{f.needed}</b> из {formatScore(remaining)}
                      <span className="text-muted-foreground"> ({Math.round((f.needed / remaining) * 100)}%)</span>
                    </>
                  )}
                  {f.status === 'achieved' && (
                    <span className="flex items-center gap-1">
                      <Check className="size-4 text-grade-5" /> уже обеспечена
                    </span>
                  )}
                  {f.status === 'impossible' && (
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <X className="size-4" /> недостижима (нужно {f.needed})
                    </span>
                  )}
                </div>
                {isNext && <span className="text-xs font-medium text-primary">следующая</span>}
              </div>
            )
          })}
          <p className="pt-1 text-xs text-muted-foreground">
            Прогноз — на конец семестра, когда все КТ будут учтены. Прошедшие КТ без баллов считаются как 0.
          </p>
        </CardContent>
      )}
    </Card>
  )
}
