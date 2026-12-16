import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { usePerformance } from '../hooks'
import { ChartCard } from '../components/charts/chartTheme'
import { PercentBarChart } from '../components/charts/PercentBarChart'

export function PerformanceMiniChartWidget() {
  const { performance, settings } = usePerformance()
  if (!performance || !settings) return <Skeleton className="h-64 rounded-2xl" />

  return (
    <ChartCard
      title="Успеваемость"
      description="Процент баллов по оценённым предметам"
      action={
        <Button asChild variant="ghost" size="sm">
          <Link to="/subjects?view=charts">
            Все графики <ArrowRight />
          </Link>
        </Button>
      }
    >
      <PercentBarChart rows={performance.rows} thresholds={settings.gradeThresholds} />
    </ChartCard>
  )
}
