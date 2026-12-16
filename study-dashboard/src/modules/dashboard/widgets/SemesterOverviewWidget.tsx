import { useQuery } from '@tanstack/react-query'
import { data } from '@/data'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { daysUntil, formatDate, plural, todayISO } from '@/core/dates'
import { useActiveSemester } from '@/hooks/useSettings'

export function SemesterOverviewWidget() {
  const { semester } = useActiveSemester()
  const { data: subjects } = useQuery({
    queryKey: ['subjects', semester?.id],
    queryFn: () => data.subjects.listBySemester(semester!.id),
    enabled: !!semester,
  })

  if (!semester) return <Skeleton className="h-36 rounded-2xl" />

  const today = todayISO()
  const total = daysUntil(semester.endDate, semester.startDate) + 1
  const passed = Math.min(Math.max(daysUntil(today, semester.startDate) + 1, 0), total)
  const left = total - passed
  const percent = Math.round((passed / total) * 100)
  const week = Math.max(1, Math.ceil(passed / 7))
  const subjectCount = subjects?.length

  const stats = [
    { value: subjectCount ?? '—', label: subjectCount === undefined ? 'предметов' : plural(subjectCount, ['предмет', 'предмета', 'предметов']) },
    { value: passed > 0 ? week : '—', label: 'неделя семестра' },
    { value: left, label: `${plural(left, ['день', 'дня', 'дней'])} до конца` },
  ]

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col gap-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div>
            <h2 className="text-lg font-medium">{semester.name}</h2>
            <p className="text-sm text-muted-foreground">
              {formatDate(semester.startDate, 'd MMMM')} — {formatDate(semester.endDate)}
            </p>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">пройдено {percent}%</p>
        </div>

        <Progress value={percent} className="h-1.5" />

        <div className="mt-auto grid grid-cols-3 divide-x divide-border">
          {stats.map((s) => (
            <div key={s.label} className="px-4 first:pl-0">
              <div className="text-[28px] leading-none font-medium tabular-nums">{s.value}</div>
              <div className="mt-1.5 text-xs text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
