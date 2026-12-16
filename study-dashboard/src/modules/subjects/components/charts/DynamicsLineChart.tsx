import { useMemo } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { GradeThresholds, ISODate } from '@/data'
import { formatDate, todayISO } from '@/core/dates'
import { cumulativeTimeline, formatPercent, type SubjectPerformance } from '../../lib/performance'
import { axisTick, ChartTooltipBox, gridProps } from './chartTheme'

interface Point {
  date: ISODate
  percent: number
  note: string
}

export function buildTimeline(rows: SubjectPerformance[], today: ISODate): Point[] {
  if (rows.length === 1) {
    return cumulativeTimeline(rows[0].controlPoints, today).map((p) => ({ ...p, note: p.title }))
  }
  const lines = rows.map((r) => cumulativeTimeline(r.controlPoints, today)).filter((l) => l.length > 0)
  const dates = [...new Set(lines.flatMap((l) => l.map((p) => p.date)))].sort()
  return dates.map((date) => {
    const values = lines
      .map((l) => l.filter((p) => p.date <= date).at(-1)?.percent)
      .filter((v): v is number => v !== undefined)
    const avg = values.reduce((a, b) => a + b, 0) / values.length
    return { date, percent: avg, note: `предметов с баллами: ${values.length}` }
  })
}

export function DynamicsLineChart({
  rows,
  thresholds,
  height = 260,
}: {
  rows: SubjectPerformance[]
  thresholds: GradeThresholds
  height?: number
}) {
  const today = todayISO()
  const data = useMemo(() => buildTimeline(rows, today), [rows, today])

  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Появится, когда пройдёт первая КТ.</p>
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid {...gridProps} vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={(d: string) => formatDate(d, 'd MMM')}
          tick={axisTick}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
        />
        <YAxis domain={[0, 100]} ticks={[0, thresholds[3], thresholds[4], thresholds[5], 100]} tick={axisTick} tickLine={false} axisLine={false} unit="%" />
        {([5, 4, 3] as const).map((g) => (
          <ReferenceLine
            key={g}
            y={thresholds[g]}
            stroke="var(--muted-foreground)"
            strokeOpacity={0.4}
            strokeDasharray="4 4"
            label={{ value: `«${g}»`, position: 'insideTopRight', fill: 'var(--muted-foreground)', fontSize: 11 }}
          />
        ))}
        <Tooltip
          cursor={{ stroke: 'var(--muted-foreground)', strokeOpacity: 0.4 }}
          content={({ active, payload }) => {
            const p = payload?.[0]?.payload as Point | undefined
            if (!active || !p) return null
            return (
              <ChartTooltipBox title={formatDate(p.date, 'd MMMM')}>
                <span className="font-semibold text-popover-foreground">{formatPercent(p.percent, 1)}</span>
                <span>{p.note}</span>
              </ChartTooltipBox>
            )
          }}
        />
        <Line
          type="monotone"
          dataKey="percent"
          stroke="var(--chart-1)"
          strokeWidth={2}
          dot={{ r: 4, fill: 'var(--chart-1)', stroke: 'var(--card)', strokeWidth: 2 }}
          activeDot={{ r: 6, fill: 'var(--chart-1)', stroke: 'var(--card)', strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
