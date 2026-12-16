import { useEffect, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Label } from '@/components/ui/label'
import type { Semester } from '@/data'
import { useActiveSemester, useCreateSemester, useUpdateSemester } from '@/hooks/useSettings'

const schema = z
  .object({
    name: z.string().trim().min(1, 'Введите название'),
    startDate: z.string().min(1, 'Укажите дату начала'),
    endDate: z.string().min(1, 'Укажите дату окончания'),
    copySubjects: z.boolean(),
    makeActive: z.boolean(),
  })
  .refine((v) => v.endDate > v.startDate, {
    message: 'Окончание должно быть позже начала',
    path: ['endDate'],
  })

type FormValues = z.infer<typeof schema>

interface Props {
  trigger: ReactNode
  semester?: Semester
}

export function SemesterFormDialog({ trigger, semester }: Props) {
  const [open, setOpen] = useState(false)
  const { semester: active } = useActiveSemester()
  const create = useCreateSemester()
  const update = useUpdateSemester()
  const isEdit = !!semester

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      startDate: '',
      endDate: '',
      copySubjects: true,
      makeActive: true,
    },
  })

  useEffect(() => {
    if (!open) return
    form.reset({
      name: semester?.name ?? '',
      startDate: semester?.startDate ?? '',
      endDate: semester?.endDate ?? '',
      copySubjects: true,
      makeActive: true,
    })
  }, [open, semester, form])

  const onSubmit = form.handleSubmit(async (v) => {
    const input = { name: v.name, startDate: v.startDate, endDate: v.endDate }
    if (isEdit) {
      await update.mutateAsync({ id: semester.id, patch: input })
    } else {
      await create.mutateAsync({
        input,
        copySubjectsFrom: v.copySubjects ? active?.id : undefined,
        makeActive: v.makeActive,
      })
    }
    setOpen(false)
  })

  const { errors } = form.formState

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Редактировать семестр' : 'Новый семестр'}</DialogTitle>
          <DialogDescription>
            {isEdit ? 'Измени название или даты' : 'Предметы, КТ и события привязываются к семестру'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="sem-name">Название</Label>
            <Input id="sem-name" placeholder="Весенний семестр 2027" {...form.register('name')} aria-invalid={!!errors.name} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="sem-start">Начало</Label>
              <Input id="sem-start" type="date" {...form.register('startDate')} aria-invalid={!!errors.startDate} />
              {errors.startDate && <p className="text-sm text-destructive">{errors.startDate.message}</p>}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="sem-end">Окончание</Label>
              <Input id="sem-end" type="date" {...form.register('endDate')} aria-invalid={!!errors.endDate} />
              {errors.endDate && <p className="text-sm text-destructive">{errors.endDate.message}</p>}
            </div>
          </div>

          {!isEdit && (
            <div className="flex flex-col gap-3 rounded-xl bg-muted/60 p-3">
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <Checkbox
                  checked={form.watch('copySubjects')}
                  onCheckedChange={(c) => form.setValue('copySubjects', c === true)}
                  className="mt-0.5"
                />
                <span>
                  Скопировать предметы из «{active?.name}»
                  <span className="block text-muted-foreground">Без КТ и баллов, посещаемость обнулится</span>
                </span>
              </label>
              <label className="flex cursor-pointer items-center gap-3 text-sm">
                <Checkbox
                  checked={form.watch('makeActive')}
                  onCheckedChange={(c) => form.setValue('makeActive', c === true)}
                />
                Сделать текущим
              </label>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {isEdit ? 'Сохранить' : 'Создать'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
