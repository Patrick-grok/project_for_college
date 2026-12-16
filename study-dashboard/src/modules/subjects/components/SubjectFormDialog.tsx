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
import { FormField, parseNumber } from '@/components/common/FormField'
import { CONTROL_TYPE_LABELS, type ControlType, type Subject } from '@/data'
import { useSettings } from '@/hooks/useSettings'
import { useCreateSubject, useUpdateSubject } from '../hooks'

const countField = z.string().refine((v) => {
  const n = parseNumber(v)
  return n === null || (Number.isInteger(n) && n >= 0)
}, 'Целое число от 0')

const schema = z
  .object({
    name: z.string().trim().min(1, 'Введите название'),
    teachers: z.string(),
    controlType: z.enum(['none', 'exam', 'credit', 'diff_credit']),
    attended: countField,
    total: countField,
  })
  .refine((v) => (parseNumber(v.attended) ?? 0) <= (parseNumber(v.total) ?? 0), {
    message: 'Посещено не может быть больше, чем всего',
    path: ['attended'],
  })

type FormValues = z.infer<typeof schema>

export function SubjectFormDialog({ trigger, subject }: { trigger: ReactNode; subject?: Subject }) {
  const [open, setOpen] = useState(false)
  const { data: settings } = useSettings()
  const create = useCreateSubject()
  const update = useUpdateSubject('Предмет сохранён')

  const form = useForm<FormValues>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (!open) return
    form.reset({
      name: subject?.name ?? '',
      teachers: subject?.teachers.join('\n') ?? '',
      controlType: subject?.controlType ?? 'none',
      attended: String(subject?.attendance.attended ?? 0),
      total: String(subject?.attendance.total ?? 0),
    })
  }, [open, subject, form])

  const onSubmit = form.handleSubmit(async (v) => {
    const payload = {
      name: v.name.trim(),
      teachers: v.teachers.split('\n').map((t) => t.trim()).filter(Boolean),
      controlType: v.controlType === 'none' ? null : (v.controlType as ControlType),
      attendance: { attended: parseNumber(v.attended) ?? 0, total: parseNumber(v.total) ?? 0 },
    }
    if (subject) await update.mutateAsync({ id: subject.id, patch: payload })
    else if (settings) await create.mutateAsync({ ...payload, semesterId: settings.activeSemesterId })
    setOpen(false)
  })

  const { errors } = form.formState

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{subject ? 'Редактировать предмет' : 'Новый предмет'}</DialogTitle>
          <DialogDescription>КТ и баллы добавляются на странице предмета</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <FormField label="Название" htmlFor="subj-name" error={errors.name?.message}>
            <Input id="subj-name" {...form.register('name')} aria-invalid={!!errors.name} />
          </FormField>

          <FormField label="Преподаватели" htmlFor="subj-teachers" hint="Каждый — с новой строки. Можно оставить пустым.">
            <Textarea id="subj-teachers" rows={2} {...form.register('teachers')} />
          </FormField>

          <FormField label="Тип контроля">
            <Select
              value={form.watch('controlType')}
              onValueChange={(v) => form.setValue('controlType', v as FormValues['controlType'])}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Не указан</SelectItem>
                {Object.entries(CONTROL_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Посещено занятий" htmlFor="subj-att" error={errors.attended?.message}>
              <Input id="subj-att" inputMode="numeric" {...form.register('attended')} aria-invalid={!!errors.attended} />
            </FormField>
            <FormField label="Всего занятий" htmlFor="subj-total" error={errors.total?.message}>
              <Input id="subj-total" inputMode="numeric" {...form.register('total')} aria-invalid={!!errors.total} />
            </FormField>
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {subject ? 'Сохранить' : 'Добавить'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
