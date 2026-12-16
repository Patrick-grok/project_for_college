import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { GradeThresholds } from '@/data'
import { formatPercent, formatScore, type SubjectPerformance } from '../../lib/performance'
import { axisTick, ChartTooltipBox, GRADE_FILL, gridProps, hoverCursor, shortName, useNarrowScreen } from './chartTheme'

interface Datum {
  name: string
  fullName: string
  percent: number
  earned: number
  available: number
  grade: number | null
}

export function PercentBarChart({
  rows,
  thresholds,
  compact = false,
}: {
  rows: SubjectPerformance[]
  thresholds: GradeThresholds
  compact?: boolean
}) {
  const narrow = useNarrowScreen() || compact
  const data: Datum[] = rows
    .filter((r) => r.score.percent !== null)
    .map((r) => ({
      name: shortName(r.subject.name, narrow ? 12 : 22),
      fullName: r.subject.name,
      percent: Math.round(r.score.percent! * 10) / 10,
      earned: r.score.earned,
      available: r.score.available,
      grade: r.score.grade,
    }))

  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Пока нет оценённых предметов — внеси баллы за КТ.</p>
  }

  const height = data.length * 34 + 40

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 0 }} barCategoryGap={8}>
        <CartesianGrid {...gridProps} horizontal={false} />
        <XAxis type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={axisTick} tickLine={false} axisLine={false} unit="%" />
        <YAxis
          type="category"
          dataKey="name"
          width={narrow ? 116 : 170}
          tick={axisTick}
          tickLine={false}
          axisLine={false}
        />
        {([5, 4, 3] as const).map((g) => (
          <ReferenceLine
            key={g}
            x={thresholds[g]}
            stroke="var(--muted-foreground)"
            strokeOpacity={0.5}
            strokeDasharray="4 4"
            label={{ value: String(g), position: 'top', fill: 'var(--muted-foreground)', fontSize: 11 }}
          />
        ))}
        <Tooltip
          cursor={hoverCursor}
          content={({ active, payload }) => {
            const d = payload?.[0]?.payload as Datum | undefined
            if (!active || !d) return null
            return (
              <ChartTooltipBox title={d.fullName}>
                <span>
                  {formatPercent(d.percent, 1)} · оценка {d.grade ?? '—'}
                </span>
                <span>
                  {formatScore(d.earned)} из {formatScore(d.available)} / 100
                </span>
              </ChartTooltipBox>
            )
          }}
        />
        <Bar dataKey="percent" radius={[0, 4, 4, 0]} maxBarSize={18}>
          {data.map((d) => (
            <Cell key={d.fullName} fill={GRADE_FILL[d.grade ?? 'none']} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
