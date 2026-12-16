import type { SubjectScore } from '@/core/grading'
import { GRADE_STYLES } from '@/components/common/GradeBadge'
import { cn } from '@/lib/utils'

export function ScoreBar({ score, className }: { score: SubjectScore; className?: string }) {
  const scale = Math.max(100, score.totalMax)
  const available = (score.available / scale) * 100
  const earned = (score.earned / scale) * 100
  const style = GRADE_STYLES[score.grade ?? 'none']

  return (
    <div
      className={cn('relative h-2 overflow-hidden rounded-full bg-muted', className)}
      role="img"
      aria-label={`Набрано ${score.earned} из ${score.available}, максимум 100`}
    >
      <div className={cn('absolute inset-y-0 left-0 rounded-full opacity-25', style.fill)} style={{ width: `${available}%` }} />
      <div
        className={cn('absolute inset-y-0 left-0 rounded-full', style.fill)}
        style={{ width: `${earned}%` }}
      />
    </div>
  )
}
