import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatPercent, type SubjectPerformance } from '../../lib/performance'
import { axisTick, ChartTooltipBox, gridProps, hoverCursor, shortName, useNarrowScreen } from './chartTheme'

interface Datum {
  name: string
  fullName: string
  percent: number
  attended: number
  total: number
  low: boolean
}

export function AttendanceBarChart({ rows, warnPercent }: { rows: SubjectPerformance[]; warnPercent: number }) {
  const narrow = useNarrowScreen()
  const data: Datum[] = rows
    .filter((r) => r.attendance !== null)
    .map((r) => ({
      name: shortName(r.subject.name, narrow ? 12 : 22),
      fullName: r.subject.name,
      percent: Math.round(r.attendance! * 10) / 10,
      attended: r.subject.attendance.attended,
      total: r.subject.attendance.total,
      low: r.lowAttendance,
    }))

  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Отмечай занятия на странице предмета — здесь появится график.
      </p>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={data.length * 34 + 40}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 0 }} barCategoryGap={8}>
        <CartesianGrid {...gridProps} horizontal={false} />
        <XAxis type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={axisTick} tickLine={false} axisLine={false} unit="%" />
        <YAxis type="category" dataKey="name" width={narrow ? 116 : 170} tick={axisTick} tickLine={false} axisLine={false} />
        <ReferenceLine
          x={warnPercent}
          stroke="var(--grade-3)"
          strokeDasharray="4 4"
          label={{ value: `${warnPercent}%`, position: 'top', fill: 'var(--muted-foreground)', fontSize: 11 }}
        />
        <Tooltip
          cursor={hoverCursor}
          content={({ active, payload }) => {
            const d = payload?.[0]?.payload as Datum | undefined
            if (!active || !d) return null
            return (
              <ChartTooltipBox title={d.fullName}>
                <span>
                  {formatPercent(d.percent, 1)} — {d.attended} из {d.total}
                </span>
                {d.low && <span className="text-grade-3">ниже порога {warnPercent}%</span>}
              </ChartTooltipBox>
            )
          }}
        />
        <Bar dataKey="percent" radius={[0, 4, 4, 0]} maxBarSize={18}>
          {data.map((d) => (
            <Cell key={d.fullName} fill={d.low ? 'var(--grade-3)' : 'var(--chart-2)'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
