import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { AgendaItem } from '@/core/module'
import { daysUntil, formatDate, plural } from '@/core/dates'
import { cn } from '@/lib/utils'
import { urgencyOf, type Urgency } from '../lib/agenda'

export function DaysBadge({ item, days, urgency }: { item: AgendaItem; days: number; urgency: Urgency }) {
  let text: string
  if (item.done) text = 'готово'
  else if (days < 0) text = item.overdueLabel ?? 'просрочено'
  else if (days === 0) text = 'сегодня'
  else if (days === 1) text = 'завтра'
  else text = `${days} ${plural(days, ['день', 'дня', 'дней'])}`

  return (
    <span
      className={cn(
        'shrink-0 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums',
        item.done && 'bg-grade-5-soft text-grade-5',
        !item.done && urgency === 'overdue' && 'bg-grade-2-soft text-grade-2',
        !item.done && urgency === 'urgent' && 'bg-urgent text-white',
        !item.done && urgency === 'normal' && 'bg-muted text-muted-foreground',
      )}
    >
      {text}
    </span>
  )
}

interface AgendaItemRowProps {
  item: AgendaItem
  today: string
  urgentDays: number
  showDate?: boolean
  actions?: ReactNode
}

export function AgendaItemRow({ item, today, urgentDays, showDate = true, actions }: AgendaItemRowProps) {
  const days = daysUntil(item.date, today)
  const urgency = urgencyOf(days, urgentDays)
  const tone = item.done ? 'normal' : urgency
  const showBadge = showDate || (!item.done && urgency === 'overdue')

  const body = (
    <>
      {showDate && (
        <div
          className={cn(
            'flex w-12 shrink-0 flex-col items-center rounded-xl py-1.5 leading-none transition-colors',
            tone === 'normal' && 'bg-muted/70',
            tone === 'urgent' && 'bg-urgent/12 text-urgent',
            tone === 'overdue' && 'bg-grade-2-soft text-grade-2',
          )}
        >
          <span className="text-lg font-semibold tabular-nums">{formatDate(item.date, 'd')}</span>
          <span className={cn('mt-0.5 text-xs', tone === 'normal' ? 'text-muted-foreground' : 'opacity-80')}>
            {formatDate(item.date, 'MMM').replace('.', '')}
          </span>
        </div>
      )}
      <span className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground sm:flex">
        <item.icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className={cn('truncate text-sm font-medium', item.done && 'text-muted-foreground line-through')}>
          {item.title}
        </div>
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          {showBadge && (
            <span className="sm:hidden">
              <DaysBadge item={item} days={days} urgency={urgency} />
            </span>
          )}
          <span className="truncate">
            {item.kindLabel}
            {item.time && ` · ${item.time}`}
            {item.subtitle && ` · ${item.subtitle}`}
          </span>
        </div>
      </div>
      {showBadge && (
        <span className="hidden sm:inline-flex">
          <DaysBadge item={item} days={days} urgency={urgency} />
        </span>
      )}
    </>
  )

  const className = 'group flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-muted/60'

  if (!actions && item.href) {
    return (
      <Link to={item.href} className={className}>
        {body}
      </Link>
    )
  }
  return (
    <div className={className}>
      {body}
      {actions}
    </div>
  )
}
