import { useState } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Reveal } from '@/components/common/Reveal'
import type { SemesterPerformance } from '../../lib/performance'
import { useSettings } from '@/hooks/useSettings'
import { ChartCard } from './chartTheme'
import { PercentBarChart } from './PercentBarChart'
import { DynamicsLineChart } from './DynamicsLineChart'
import { AttendanceBarChart } from './AttendanceBarChart'

export function PerformanceCharts({ performance }: { performance: SemesterPerformance }) {
  const { data: settings } = useSettings()
  const [subjectId, setSubjectId] = useState('all')
  if (!settings) return null

  const ungraded = performance.rows.length - performance.gradedCount
  const dynamicsRows =
    subjectId === 'all' ? performance.rows : performance.rows.filter((r) => r.subject.id === subjectId)

  return (
    <div className="grid grid-cols-1 gap-section lg:grid-cols-2">
      <Reveal className="lg:col-span-2">
        <ChartCard
          title="Процент баллов по предметам"
          description={`Набрано / доступно. Пунктир — пороги оценок.${ungraded ? ` Не оценено: ${ungraded}.` : ''}`}
        >
          <PercentBarChart rows={performance.rows} thresholds={settings.gradeThresholds} />
        </ChartCard>
      </Reveal>

      <Reveal index={1}>
        <ChartCard
          title="Динамика по КТ"
          description="Накопленный процент после каждой КТ"
          action={
            <Select value={subjectId} onValueChange={setSubjectId}>
              <SelectTrigger size="sm" className="max-w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все предметы (среднее)</SelectItem>
                {performance.rows.map((r) => (
                  <SelectItem key={r.subject.id} value={r.subject.id}>
                    {r.subject.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        >
          <DynamicsLineChart rows={dynamicsRows} thresholds={settings.gradeThresholds} />
        </ChartCard>
      </Reveal>

      <Reveal index={2}>
        <ChartCard title="Посещаемость" description={`Пунктир — порог ${settings.attendanceWarnPercent}%: ниже — предмет попадает в «Требует внимания»`}>
          <AttendanceBarChart rows={performance.rows} warnPercent={settings.attendanceWarnPercent} />
        </ChartCard>
      </Reveal>
    </div>
  )
}
