import { Link } from 'react-router'
import { CircleAlert, UserRound, Users } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { GradeBadge } from '@/components/common/GradeBadge'
import { CONTROL_TYPE_LABELS } from '@/data'
import { formatPercent, formatScore, type SubjectPerformance } from '../lib/performance'
import { ScoreBar } from './ScoreBar'

export function SubjectCard({ row }: { row: SubjectPerformance }) {
  const { subject, score, attendance, lowAttendance } = row
  const TeacherIcon = subject.teachers.length > 1 ? Users : UserRound

  return (
    <Link to={`/subjects/${subject.id}`} className="block h-full rounded-2xl focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none">
      <Card className="card-hover h-full gap-4">
        <div className="flex items-start gap-3 px-card">
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 leading-snug font-semibold">{subject.name}</h3>
            <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-muted-foreground">
              <TeacherIcon className="size-3.5 shrink-0" />
              <span className="truncate">
                {subject.teachers.length ? subject.teachers.join(', ') : 'Преподаватель не указан'}
              </span>
            </p>
          </div>
          <GradeBadge grade={score.grade} size="lg" />
        </div>

        <div className="flex flex-col gap-2 px-card">
          <div className="flex items-baseline justify-between text-sm">
            <span>
              <b className="text-base">{formatScore(score.earned)}</b>
              <span className="text-muted-foreground"> из {formatScore(score.available)} / 100</span>
            </span>
            <span className="font-medium">{formatPercent(score.percent)}</span>
          </div>
          <ScoreBar score={score} />
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2 px-card text-xs">
          {subject.controlType && <Badge variant="secondary">{CONTROL_TYPE_LABELS[subject.controlType]}</Badge>}
          <Badge variant="outline" className={lowAttendance ? 'border-grade-3/50 text-grade-3' : undefined}>
            Посещаемость {formatPercent(attendance)}
          </Badge>
          {score.missingScores.length > 0 && (
            <Badge variant="outline" className="border-grade-3/50 text-grade-3">
              <CircleAlert /> Внеси баллы: {score.missingScores.length}
            </Badge>
          )}
        </div>
      </Card>
    </Link>
  )
}
