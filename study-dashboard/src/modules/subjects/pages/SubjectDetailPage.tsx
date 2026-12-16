import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, CircleAlert, Pencil, SearchX, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { GradeBadge } from '@/components/common/GradeBadge'
import { Reveal } from '@/components/common/Reveal'
import { GRADE_LABELS } from '@/core/grading'
import { plural, todayISO } from '@/core/dates'
import { CONTROL_TYPE_LABELS, data } from '@/data'
import { useSettings } from '@/hooks/useSettings'
import { useDeleteSubject, useSubject } from '../hooks'
import { buildPerformance, formatPercent, formatScore } from '../lib/performance'
import { ScoreBar } from '../components/ScoreBar'
import { ControlPointList } from '../components/ControlPointList'
import { GradeCalculator } from '../components/GradeCalculator'
import { AttendanceCard } from '../components/AttendanceCard'
import { SubjectFormDialog } from '../components/SubjectFormDialog'
import { ChartCard } from '../components/charts/chartTheme'
import { DynamicsLineChart } from '../components/charts/DynamicsLineChart'

export function SubjectDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: subject, isLoading } = useSubject(id)
  const { data: settings } = useSettings()
  const { data: cps } = useQuery({
    queryKey: ['controlPoints', 'subject', id],
    queryFn: () => data.controlPoints.listBySubject(id!),
    enabled: !!id,
  })
  const remove = useDeleteSubject()
  const today = todayISO()

  const row = useMemo(() => {
    if (!subject || !cps || !settings) return null
    return buildPerformance([subject], cps, settings, today).rows[0]
  }, [subject, cps, settings, today])

  if (!isLoading && subject === null) {
    return (
      <EmptyState
        icon={SearchX}
        title="Предмет не найден"
        description="Возможно, он был удалён"
        action={
          <Button asChild variant="outline">
            <Link to="/subjects">К списку предметов</Link>
          </Button>
        }
      />
    )
  }

  if (!subject || !row || !settings) return <Skeleton className="h-96 rounded-2xl" />

  const { score } = row

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 text-muted-foreground">
        <Link to="/subjects">
          <ArrowLeft /> Предметы
        </Link>
      </Button>

      <header className="mb-section flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight font-semibold md:text-[32px]">{subject.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{subject.teachers.length ? subject.teachers.join(', ') : 'Преподаватель не указан'}</span>
            <Badge variant="secondary">
              {subject.controlType ? CONTROL_TYPE_LABELS[subject.controlType] : 'Тип контроля не указан'}
            </Badge>
          </div>
        </div>
        <div className="flex gap-2">
          <SubjectFormDialog
            subject={subject}
            trigger={
              <Button variant="outline">
                <Pencil /> Изменить
              </Button>
            }
          />
          <ConfirmDialog
            title={`Удалить «${subject.name}»?`}
            description="Удалятся все КТ и баллы этого предмета. События и заметки останутся, но без привязки к предмету."
            confirmLabel="Удалить"
            destructive
            onConfirm={() => remove.mutate(subject.id, { onSuccess: () => navigate('/subjects') })}
            trigger={
              <Button variant="outline" size="icon" aria-label="Удалить предмет" className="hover:text-destructive">
                <Trash2 />
              </Button>
            }
          />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-section lg:grid-cols-3">
        <div className="flex flex-col gap-section lg:col-span-2">
          <Reveal>
            <Card>
              <CardContent className="flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  <GradeBadge grade={score.grade} size="lg" className="size-16 text-3xl" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-muted-foreground">
                      {score.grade ? GRADE_LABELS[score.grade] : 'Не оценено — ещё не было КТ'}
                    </div>
                    <div className="text-2xl font-medium tabular-nums">
                      {formatScore(score.earned)}{' '}
                      <span className="text-base font-medium text-muted-foreground">
                        из {formatScore(score.available)} / 100
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[32px] leading-none font-medium tabular-nums">{formatPercent(score.percent)}</div>
                    <div className="text-xs text-muted-foreground">от доступных</div>
                  </div>
                </div>
                <ScoreBar score={score} className="h-3" />
                <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                  <span>набрано / доступно сейчас</span>
                  <span>
                    впереди ещё {formatScore(score.upcomingMax)} {plural(score.upcomingMax, ['балл', 'балла', 'баллов'])}
                  </span>
                </div>
                {score.missingScores.length > 0 && (
                  <p className="flex items-center gap-2 rounded-xl bg-grade-3-soft p-3 text-sm">
                    <CircleAlert className="size-4 shrink-0 text-grade-3" />
                    Внеси баллы за КТ: {score.missingScores.map((c) => c.title).join(', ')}. Пока они считаются как 0.
                  </p>
                )}
              </CardContent>
            </Card>
          </Reveal>

          <Reveal index={1}>
            <ControlPointList subjectId={subject.id} controlPoints={row.controlPoints} />
          </Reveal>

          <Reveal index={2}>
            <ChartCard title="Динамика" description="Накопленный процент после каждой КТ">
              <DynamicsLineChart rows={[row]} thresholds={settings.gradeThresholds} height={220} />
            </ChartCard>
          </Reveal>
        </div>

        <div className="flex flex-col gap-section">
          <Reveal index={1}>
            <GradeCalculator score={score} thresholds={settings.gradeThresholds} />
          </Reveal>
          <Reveal index={2}>
            <AttendanceCard subject={subject} warnPercent={settings.attendanceWarnPercent} />
          </Reveal>
        </div>
      </div>
    </>
  )
}
