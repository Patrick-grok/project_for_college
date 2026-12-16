import type { Grade } from '@/core/grading'
import { cn } from '@/lib/utils'

export const GRADE_STYLES: Record<Grade | 'none', { badge: string; text: string; fill: string }> = {
  5: { badge: 'bg-grade-5-soft text-grade-5', text: 'text-grade-5', fill: 'bg-grade-5' },
  4: { badge: 'bg-grade-4-soft text-grade-4', text: 'text-grade-4', fill: 'bg-grade-4' },
  3: { badge: 'bg-grade-3-soft text-grade-3', text: 'text-grade-3', fill: 'bg-grade-3' },
  2: { badge: 'bg-grade-2-soft text-grade-2', text: 'text-grade-2', fill: 'bg-grade-2' },
  none: { badge: 'bg-grade-none-soft text-grade-none', text: 'text-grade-none', fill: 'bg-grade-none' },
}

const HAND_LOOP =
  'M30.6 9.2C26.2 4.9 17.1 3.6 10.9 7.4 4.4 11.3 2.6 20.6 6.3 27.2 10.2 34.1 19.6 37.3 27.3 34.4 34.6 31.6 38.3 23.2 35.8 15.6 34.5 11.6 31.3 8.3 26.9 6.6 23.2 5.2 18.4 5.1 14.3 6.9'

interface GradeBadgeProps {
  grade: Grade | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function GradeBadge({ grade, size = 'md', className }: GradeBadgeProps) {
  const style = GRADE_STYLES[grade ?? 'none']
  return (
    <span
      title={grade === null ? 'Не оценено' : `Оценка ${grade}`}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center font-semibold tabular-nums',
        size === 'sm' && 'size-6 text-xs',
        size === 'md' && 'size-8 text-sm',
        size === 'lg' && 'size-12 text-xl',
        style.text,
        className,
      )}
    >
      {grade !== null && (
        <svg viewBox="0 0 40 40" aria-hidden="true" className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] -rotate-6">

          <path
            d={HAND_LOOP}
            fill="none"
            stroke="currentColor"
            strokeWidth={size === 'sm' ? 1.5 : 1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
      <span className="relative">{grade ?? '—'}</span>
    </span>
  )
}
