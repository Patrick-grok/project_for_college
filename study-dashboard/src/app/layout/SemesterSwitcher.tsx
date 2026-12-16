import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useSemesters, useSettings, useUpdateSettings } from '@/hooks/useSettings'
import { cn } from '@/lib/utils'

export function SemesterSwitcher({ compact = false }: { compact?: boolean }) {
  const { data: semesters = [] } = useSemesters()
  const { data: settings } = useSettings()
  const update = useUpdateSettings()

  if (!settings) return null

  return (
    <Select
      value={settings.activeSemesterId}
      onValueChange={(id) => update.mutate({ activeSemesterId: id })}
    >
      <SelectTrigger
        aria-label="Семестр"
        className={cn('w-full bg-card', compact ? 'h-9 text-xs' : 'h-auto py-2 shadow-soft data-[size=default]:h-auto')}
      >
        {compact ? (
          <SelectValue placeholder="Семестр" />
        ) : (
          <span className="flex min-w-0 flex-1 flex-col items-start text-left">
            <span className="text-[11px] leading-tight text-muted-foreground">Семестр</span>
            <span className="w-full truncate text-sm leading-tight font-medium">
              <SelectValue placeholder="Выбери семестр" />
            </span>
          </span>
        )}
      </SelectTrigger>
      <SelectContent>
        {semesters.map((s) => (
          <SelectItem key={s.id} value={s.id}>
            {s.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
