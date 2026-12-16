import { useEffect, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { TriangleAlert } from 'lucide-react'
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
import { FormField, parseNumber } from '@/components/common/FormField'
import type { ControlPoint, ID } from '@/data'
import { todayISO } from '@/core/dates'
import { useSaveControlPoint } from '../hooks'
import { formatScore } from '../lib/performance'

const schema = z
  .object({
    title: z.string().trim().min(1, 'Введите название'),
    date: z.string().min(1, 'Укажите дату'),
    maxScore: z.string().refine((v) => {
      const n = parseNumber(v)
      return n !== null && n > 0 && n <= 100
    }, 'Число от 1 до 100'),
    score: z.string().refine((v) => {
      const n = parseNumber(v)
      return n === null || n >= 0
    }, 'Число от 0 (или пусто)'),
  })
  .refine((v) => (parseNumber(v.score) ?? 0) <= (parseNumber(v.maxScore) ?? Infinity), {
    message: 'Больше максимума',
    path: ['score'],
  })

type FormValues = z.infer<typeof schema>

interface Props {
  trigger: ReactNode
  subjectId: ID
  controlPoint?: ControlPoint
  otherMaxSum: number
}

export function ControlPointFormDialog({ trigger, subjectId, controlPoint, otherMaxSum }: Props) {
  const [open, setOpen] = useState(false)
  const save = useSaveControlPoint()
  const form = useForm<FormValues>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (!open) return
    form.reset({
      title: controlPoint?.title ?? '',
      date: controlPoint?.date ?? todayISO(),
      maxScore: controlPoint ? String(controlPoint.maxScore) : '',
      score: controlPoint?.score != null ? String(controlPoint.score) : '',
    })
  }, [open, controlPoint, form])

  const onSubmit = form.handleSubmit(async (v) => {
    await save.mutateAsync({
      id: controlPoint?.id,
      input: {
        subjectId,
        title: v.title.trim(),
        date: v.date,
        maxScore: parseNumber(v.maxScore)!,
        score: parseNumber(v.score),
      },
    })
    setOpen(false)
  })

  const { errors } = form.formState
  const total = otherMaxSum + (parseNumber(form.watch('maxScore') ?? '') || 0)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{controlPoint ? 'Редактировать КТ' : 'Новая контрольная точка'}</DialogTitle>
          <DialogDescription>
            Баллы можно оставить пустыми и внести после сдачи.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <FormField label="Название" htmlFor="cp-title" error={errors.title?.message}>
            <Input id="cp-title" placeholder="КТ 1" {...form.register('title')} aria-invalid={!!errors.title} />
          </FormField>

          <FormField label="Дата сдачи" htmlFor="cp-date" error={errors.date?.message}>
            <Input id="cp-date" type="date" {...form.register('date')} aria-invalid={!!errors.date} />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Максимум баллов" htmlFor="cp-max" error={errors.maxScore?.message}>
              <Input id="cp-max" inputMode="decimal" placeholder="20" {...form.register('maxScore')} aria-invalid={!!errors.maxScore} />
            </FormField>
            <FormField label="Получено" htmlFor="cp-score" error={errors.score?.message} hint="Пусто — ещё не сдана">
              <Input id="cp-score" inputMode="decimal" placeholder="—" {...form.register('score')} aria-invalid={!!errors.score} />
            </FormField>
          </div>

          {total > 100 && (
            <p className="flex items-start gap-2 rounded-xl bg-grade-3-soft p-3 text-sm">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-grade-3" />
              Сумма максимумов всех КТ предмета будет {formatScore(total)} — больше 100. Проверь баллы.
            </p>
          )}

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
