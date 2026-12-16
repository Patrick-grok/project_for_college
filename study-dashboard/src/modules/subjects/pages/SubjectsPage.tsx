import { useSearchParams } from 'react-router'
import { BookOpen, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/common/PageHeader'
import { Reveal } from '@/components/common/Reveal'
import { StatCard } from '@/components/common/StatCard'
import { EmptyState } from '@/components/common/EmptyState'
import { useActiveSemester } from '@/hooks/useSettings'
import { usePerformance } from '../hooks'
import { formatPercent } from '../lib/performance'
import { SubjectCard } from '../components/SubjectCard'
import { SubjectsTable } from '../components/SubjectsTable'
import { SubjectFormDialog } from '../components/SubjectFormDialog'
import { PerformanceCharts } from '../components/charts/PerformanceCharts'

const VIEWS = ['cards', 'table', 'charts'] as const
type View = (typeof VIEWS)[number]

export function SubjectsPage() {
  const { semester } = useActiveSemester()
  const { performance } = usePerformance()
  const [params, setParams] = useSearchParams()
  const view: View = VIEWS.includes(params.get('view') as View) ? (params.get('view') as View) : 'cards'

  const addButton = (
    <SubjectFormDialog
      trigger={
        <Button>
          <Plus /> Предмет
        </Button>
      }
    />
  )

  return (
    <>
      <PageHeader title="Предметы" description={semester?.name} actions={addButton} />

      {!performance ? (
        <div className="grid grid-cols-1 gap-section sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : performance.rows.length === 0 ? (
        <EmptyState icon={BookOpen} title="Предметов пока нет" description="Добавь первый предмет семестра" action={addButton} />
      ) : (
        <div className="flex flex-col gap-section">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-section">
            {[
              {
                label: 'Средний балл',
                value: performance.averageGrade?.toLocaleString('ru-RU') ?? '—',
                hint: `оценено ${performance.gradedCount} из ${performance.rows.length}`,
              },
              { label: 'Средний процент', value: formatPercent(performance.averagePercent), hint: 'от доступных баллов' },
              {
                label: 'Внести баллы',
                value: performance.rows.reduce((s, r) => s + r.score.missingScores.length, 0),
                hint: 'КТ без баллов',
              },
              { label: 'Посещаемость', value: formatPercent(performance.attendance), hint: 'по всем предметам' },
            ].map((s, i) => (
              <Reveal key={s.label} index={i}>
                <StatCard {...s} className="h-full" />
              </Reveal>
            ))}
          </div>

          <Tabs value={view} onValueChange={(v) => setParams({ view: v }, { replace: true })}>
            <TabsList>
              <TabsTrigger value="cards">Карточки</TabsTrigger>
              <TabsTrigger value="table">Таблица</TabsTrigger>
              <TabsTrigger value="charts">Графики</TabsTrigger>
            </TabsList>

            <TabsContent value="cards" className="mt-3">
              <div className="grid grid-cols-1 gap-section sm:grid-cols-2 lg:grid-cols-3">
                {performance.rows.map((row, i) => (
                  <Reveal key={row.subject.id} index={i}>
                    <SubjectCard row={row} />
                  </Reveal>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="table" className="mt-3">
              <Reveal>
                <SubjectsTable rows={performance.rows} />
              </Reveal>
            </TabsContent>

            <TabsContent value="charts" className="mt-3">
              <PerformanceCharts performance={performance} />
            </TabsContent>
          </Tabs>
        </div>
      )}
    </>
  )
}
