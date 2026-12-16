import { Suspense } from 'react'
import { getDashboardWidgets } from '@/core/registry'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/common/PageHeader'
import { Reveal } from '@/components/common/Reveal'
import { daysUntil, formatDate, todayISO } from '@/core/dates'
import { cn } from '@/lib/utils'
import { useAuth } from '@/app/auth/AuthProvider'
import { useActiveSemester } from '@/hooks/useSettings'

const SPAN_CLASS = { 1: 'md:col-span-1', 2: 'md:col-span-2', 3: 'md:col-span-3' } as const

export function DashboardPage() {
  const { displayName } = useAuth()
  const { semester } = useActiveSemester()
  const today = todayISO()

  const title = formatDate(today, 'EEEE, d MMMM')
  const passed = semester ? daysUntil(today, semester.startDate) + 1 : 0
  const inSemester = semester && passed > 0 && today <= semester.endDate
  const context = [displayName, inSemester ? `${Math.ceil(passed / 7)}-я неделя` : null, semester?.name]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      <PageHeader title={<span className="block first-letter:uppercase">{title}</span>} description={context || undefined} />

      <div className="grid grid-cols-1 gap-section md:grid-cols-3">
        {getDashboardWidgets().map((w, i) => (
          <Reveal key={w.id} index={i} className={cn('h-full [&>*]:h-full', SPAN_CLASS[w.span ?? 1])}>
            <Suspense fallback={<Skeleton className="h-48 rounded-2xl" />}>
              <w.component />
            </Suspense>
          </Reveal>
        ))}
      </div>
    </>
  )
}
