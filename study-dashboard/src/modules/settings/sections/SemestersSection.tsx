import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { formatDate } from '@/core/dates'
import { useDeleteSemester, useSemesters, useSettings, useUpdateSettings } from '@/hooks/useSettings'
import { cn } from '@/lib/utils'
import { SemesterFormDialog } from '../components/SemesterFormDialog'

export function SemestersSection() {
  const { data: semesters = [] } = useSemesters()
  const { data: settings } = useSettings()
  const updateSettings = useUpdateSettings('Текущий семестр изменён')
  const remove = useDeleteSemester()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Семестры</CardTitle>
        <CardDescription>Новый семестр — с чистыми КТ; старые остаются в архиве</CardDescription>
        <CardAction>
          <SemesterFormDialog
            trigger={
              <Button size="sm">
                <Plus /> Новый
              </Button>
            }
          />
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2">
          {semesters.map((s) => {
            const isActive = s.id === settings?.activeSemesterId
            return (
              <li
                key={s.id}
                className={cn(
                  'flex flex-wrap items-center gap-3 rounded-xl border p-3 transition-colors',
                  isActive ? 'border-primary/40 bg-accent/50' : 'border-border/60',
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-medium">
                    <span className="truncate">{s.name}</span>
                    {isActive && <Badge>Текущий</Badge>}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {formatDate(s.startDate, 'd MMM yyyy')} — {formatDate(s.endDate, 'd MMM yyyy')}
                  </div>
                </div>
                <div className="flex gap-1">
                  {!isActive && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => updateSettings.mutate({ activeSemesterId: s.id })}
                    >
                      <Check /> Сделать текущим
                    </Button>
                  )}
                  <SemesterFormDialog
                    semester={s}
                    trigger={
                      <Button variant="ghost" size="icon-sm" aria-label="Редактировать">
                        <Pencil />
                      </Button>
                    }
                  />
                  <ConfirmDialog
                    title={`Удалить «${s.name}»?`}
                    description="Будут удалены все предметы, КТ и события этого семестра. Заметки останутся. Отменить нельзя — сначала сделай резервную копию."
                    confirmLabel="Удалить"
                    destructive
                    onConfirm={() => remove.mutate(s.id)}
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Удалить"
                        disabled={isActive}
                        title={isActive ? 'Текущий семестр удалить нельзя' : undefined}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 />
                      </Button>
                    }
                  />
                </div>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
