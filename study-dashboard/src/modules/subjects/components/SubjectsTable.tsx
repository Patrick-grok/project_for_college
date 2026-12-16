import { useNavigate } from 'react-router'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { GradeBadge, GRADE_STYLES } from '@/components/common/GradeBadge'
import { CONTROL_TYPE_LABELS } from '@/data'
import { cn } from '@/lib/utils'
import { formatPercent, formatScore, type SubjectPerformance } from '../lib/performance'

function NextGradeCell({ row }: { row: SubjectPerformance }) {
  const { next, score } = row
  if (score.grade === 5) return <span className="text-muted-foreground">максимум</span>
  if (!next) return <span className="text-muted-foreground">нет будущих КТ</span>
  if (next.status === 'achieved') return <span>«{next.grade}» обеспечена</span>
  if (next.status === 'impossible') return <span className="text-muted-foreground">«{next.grade}» недостижима</span>
  return (
    <span>
      до «{next.grade}»: <b>{next.needed}</b> из {formatScore(score.upcomingMax)}
    </span>
  )
}

export function SubjectsTable({ rows }: { rows: SubjectPerformance[] }) {
  const navigate = useNavigate()

  return (
    <div className="rounded-2xl border border-border/60 bg-card shadow-soft">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-5">Предмет</TableHead>
            <TableHead>Контроль</TableHead>
            <TableHead className="text-right">Баллы</TableHead>
            <TableHead className="text-right">%</TableHead>
            <TableHead className="text-center">Оценка</TableHead>
            <TableHead>До следующей</TableHead>
            <TableHead className="pr-5 text-right">Посещ.</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const { subject, score } = row
            return (
              <TableRow
                key={subject.id}
                className="cursor-pointer"
                onClick={() => navigate(`/subjects/${subject.id}`)}
              >
                <TableCell className="max-w-64 pl-5 font-medium">
                  <div className="flex items-center gap-3">
                    <span className={cn('h-8 w-1 shrink-0 rounded-full', GRADE_STYLES[score.grade ?? 'none'].fill)} />
                    <span className="truncate">{subject.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {subject.controlType ? CONTROL_TYPE_LABELS[subject.controlType] : '—'}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <b>{formatScore(score.earned)}</b>
                  <span className="text-muted-foreground"> из {formatScore(score.available)} / 100</span>
                </TableCell>
                <TableCell className="text-right">{formatPercent(score.percent)}</TableCell>
                <TableCell className="text-center">
                  <GradeBadge grade={score.grade} size="sm" />
                </TableCell>
                <TableCell className="text-sm whitespace-nowrap">
                  <NextGradeCell row={row} />
                </TableCell>
                <TableCell className={cn('pr-5 text-right', row.lowAttendance && 'font-semibold text-grade-3')}>
                  {formatPercent(row.attendance)}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
