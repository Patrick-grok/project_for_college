import { useSyncExternalStore, type ReactNode } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const narrowQuery = '(max-width: 640px)'

export function useNarrowScreen(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(narrowQuery)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia(narrowQuery).matches,
  )
}

export const axisTick = { fill: 'var(--muted-foreground)', fontSize: 12 }

export const gridProps = { stroke: 'var(--border)', strokeDasharray: '3 3' }

export const hoverCursor = { fill: 'var(--muted)', opacity: 0.6 }

export const GRADE_FILL: Record<string, string> = {
  5: 'var(--grade-5)',
  4: 'var(--grade-4)',
  3: 'var(--grade-3)',
  2: 'var(--grade-2)',
  none: 'var(--grade-none)',
}

export function shortName(name: string, max = 22): string {
  return name.length > max ? `${name.slice(0, max - 1).trimEnd()}…` : name
}

export function ChartTooltipBox({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="max-w-64 rounded-xl border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-lifted">
      <div className="mb-1 font-medium">{title}</div>
      <div className="flex flex-col gap-0.5 text-muted-foreground">{children}</div>
    </div>
  )
}

export function ChartCard({
  title,
  description,
  action,
  children,
}: {
  title: string
  description?: ReactNode
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription className="mt-1.5">{description}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
