import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronRight, CircleAlert, PartyPopper, TriangleAlert } from 'lucide-react'
import { getAttentionProviders } from '@/core/registry'
import type { AttentionItem } from '@/core/module'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useProviderContext } from '@/hooks/useProviderContext'
import { cn } from '@/lib/utils'

const COLLAPSED_COUNT = 4

function AttentionRow({ item }: { item: AttentionItem }) {
  const danger = item.severity === 'danger'
  const Icon = danger ? CircleAlert : TriangleAlert

  const content = (
    <>
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-lg',
          danger ? 'bg-grade-2-soft text-grade-2' : 'bg-grade-3-soft text-grade-3',
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          {item.tag && (
            <span
              className={cn(
                'shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
                danger ? 'bg-grade-2-soft text-grade-2' : 'bg-grade-3-soft text-grade-3',
              )}
            >
              {item.tag}
            </span>
          )}
          <span className="line-clamp-2 text-sm leading-snug font-medium">{item.title}</span>
        </div>
        <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.description}</div>
      </div>
      {item.href && (
        <ChevronRight className="mt-2 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      )}
    </>
  )

  const className = cn('group flex items-start gap-3 rounded-xl p-2 transition-colors', item.href && 'hover:bg-muted/60')
  return item.href ? (
    <Link to={item.href} className={className}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  )
}

export function AttentionWidget() {
  const ctx = useProviderContext()
  const [expanded, setExpanded] = useState(false)
  const { data: items } = useQuery({
    queryKey: ['attention', ctx?.semester.id, ctx?.today, ctx?.settings],
    queryFn: async () => (await Promise.all(getAttentionProviders().map((p) => p.getItems(ctx!)))).flat(),
    enabled: !!ctx,
  })

  const hasDanger = items?.some((i) => i.severity === 'danger')
  const visible = items && !expanded ? items.slice(0, COLLAPSED_COUNT) : items

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Требует внимания
          {!!items?.length && (
            <span
              className={cn(
                'rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums',
                hasDanger ? 'bg-grade-2-soft text-grade-2' : 'bg-grade-3-soft text-grade-3',
              )}
            >
              {items.length}
            </span>
          )}
        </CardTitle>
        <CardDescription>Низкие оценки, пропуски и невнесённые баллы</CardDescription>
      </CardHeader>
      <CardContent>
        {!items ? (
          <Skeleton className="h-24" />
        ) : items.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl bg-grade-5-soft p-3 text-sm">
            <PartyPopper className="size-5 text-grade-5" />
            Двоек, пропусков и долгов по КТ нет
          </div>
        ) : (
          <>
            <ul className="-mx-2 flex flex-col divide-y divide-border/50">
              {visible!.map((item) => (
                <li key={item.id} className="py-0.5">
                  <AttentionRow item={item} />
                </li>
              ))}
            </ul>
            {items.length > COLLAPSED_COUNT && (
              <Button variant="ghost" size="sm" className="mt-2 w-full text-muted-foreground" onClick={() => setExpanded(!expanded)}>
                <ChevronDown className={cn('transition-transform duration-200', expanded && 'rotate-180')} />
                {expanded ? 'Свернуть' : `Показать все (${items.length})`}
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
