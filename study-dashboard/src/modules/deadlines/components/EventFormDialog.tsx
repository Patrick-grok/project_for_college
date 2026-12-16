import { useEffect, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FormField } from '@/components/common/FormField'
import { STUDY_EVENT_TYPE_LABELS, type ISODate, type StudyEvent, type StudyEventType } from '@/data'
import { todayISO } from '@/core/dates'
import { useActiveSemester } from '@/hooks/useSettings'
import { useSubjects } from '@/modules/subjects/hooks'
import { useSaveEvent } from '../hooks'
import { EVENT_VISUALS } from '../lib/agenda'

const schema = z.object({
  title: z.string().trim().min(1, 'Введите название'),
  type: z.enum(['deadline', 'exam', 'coursework', 'other']),
  date: z.string().min(1, 'Укажите дату'),
  time: z.string(),
  subjectId: z.string(),
  description: z.string(),
})
type FormValues = z.infer<typeof schema>

interface Props {
  trigger?: ReactNode
  event?: StudyEvent
  defaultDate?: ISODate
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function EventFormDialog({ trigger, event, defaultDate, open: openProp, onOpenChange }: Props) {
  const [openState, setOpenState] = useState(false)
  const open = openProp ?? openState
  const setOpen = onOpenChange ?? setOpenState

  const { semester } = useActiveSemester()
  const { data: subjects = [] } = useSubjects(semester?.id)
  const save = useSaveEvent()
  const form = useForm<FormValues>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (!open) return
    form.reset({
      title: event?.title ?? '',
      type: event?.type ?? 'deadline',
      date: event?.date ?? defaultDate ?? todayISO(),
      time: event?.time ?? '',
      subjectId: event?.subjectId ?? 'none',
      description: event?.description ?? '',
    })
  }, [open, event, defaultDate, form])

  const onSubmit = form.handleSubmit(async (v) => {
    if (!semester) return
    await save.mutateAsync({
      id: event?.id,
      input: {
        semesterId: event?.semesterId ?? semester.id,
        title: v.title.trim(),
        type: v.type,
        date: v.date,
        time: v.time || null,
        subjectId: v.subjectId === 'none' ? null : v.subjectId,
        description: v.description.trim(),
        done: event?.done ?? false,
      },
    })
    setOpen(false)
  })

  const { errors } = form.formState

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{event ? 'Редактировать событие' : 'Новое событие'}</DialogTitle>
          <DialogDescription>КТ добавляются на странице предмета, здесь — дедлайны, экзамены и всё остальное</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <FormField label="Название" htmlFor="ev-title" error={errors.title?.message}>
            <Input id="ev-title" placeholder="Сдать лабораторную №3" {...form.register('title')} aria-invalid={!!errors.title} />
          </FormField>

          <FormField label="Тип">
            <div role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(STUDY_EVENT_TYPE_LABELS) as StudyEventType[]).map((t) => {
                const { icon: Icon, accentClass } = EVENT_VISUALS[t]
                const active = form.watch('type') === t
                return (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => form.setValue('type', t)}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 p-2 text-sm transition-colors ${
                      active ? 'border-primary bg-accent/60' : 'border-transparent bg-muted/50 hover:bg-muted'
                    }`}
                  >
                    <span className={`flex size-7 items-center justify-center rounded-lg ${accentClass}`}>
                      <Icon className="size-4" />
                    </span>
                    {STUDY_EVENT_TYPE_LABELS[t]}
                  </button>
                )
              })}
            </div>
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Дата" htmlFor="ev-date" error={errors.date?.message}>
              <Input id="ev-date" type="date" {...form.register('date')} aria-invalid={!!errors.date} />
            </FormField>
            <FormField label="Время" htmlFor="ev-time" hint="Необязательно">
              <Input id="ev-time" type="time" {...form.register('time')} />
            </FormField>
          </div>

          <FormField label="Предмет">
            <Select value={form.watch('subjectId')} onValueChange={(v) => form.setValue('subjectId', v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Без предмета</SelectItem>
                {subjects.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Описание" htmlFor="ev-desc">
            <Textarea id="ev-desc" rows={2} placeholder="Что сделать и где сдавать" {...form.register('description')} />
          </FormField>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              Сохранить
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
