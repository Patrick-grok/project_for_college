import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Bell, Pin, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FormField } from '@/components/common/FormField'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import type { Note } from '@/data'
import { todayISO } from '@/core/dates'
import { useActiveSemester } from '@/hooks/useSettings'
import { useSubjects } from '@/modules/subjects/hooks'
import { useDeleteNote, useSaveNote } from '../hooks'
import { fromReminderISO, parseTags, toReminderISO } from '../lib/notes'

const schema = z
  .object({
    title: z.string(),
    content: z.string(),
    subjectId: z.string(),
    tags: z.string(),
    pinned: z.boolean(),
    hasReminder: z.boolean(),
    reminderDate: z.string(),
    reminderTime: z.string(),
  })
  .refine((v) => v.title.trim() || v.content.trim(), { message: 'Заметка пустая', path: ['title'] })
  .refine((v) => !v.hasReminder || v.reminderDate, { message: 'Укажите дату', path: ['reminderDate'] })
type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  note?: Note
  knownTags: string[]
}

export function NoteEditorDialog({ open, onOpenChange, note, knownTags }: Props) {
  const { semester } = useActiveSemester()
  const { data: subjects = [] } = useSubjects(semester?.id)
  const save = useSaveNote()
  const remove = useDeleteNote()
  const form = useForm<FormValues>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (!open) return
    const reminder = note?.reminderAt ? fromReminderISO(note.reminderAt) : null
    form.reset({
      title: note?.title ?? '',
      content: note?.content ?? '',
      subjectId: note?.subjectId ?? 'none',
      tags: note?.tags.join(', ') ?? '',
      pinned: note?.pinned ?? false,
      hasReminder: !!reminder,
      reminderDate: reminder?.date ?? todayISO(),
      reminderTime: reminder?.time ?? '09:00',
    })
  }, [open, note, form])

  const subjectOutside = !!note?.subjectId && !subjects.some((s) => s.id === note.subjectId)

  const onSubmit = form.handleSubmit(async (v) => {
    await save.mutateAsync({
      id: note?.id,
      input: {
        title: v.title.trim(),
        content: v.content.trim(),
        subjectId: v.subjectId === 'none' ? null : v.subjectId,
        tags: parseTags(v.tags),
        pinned: v.pinned,
        reminderAt: v.hasReminder ? toReminderISO(v.reminderDate, v.reminderTime) : null,
      },
    })
    onOpenChange(false)
  })

  const { errors } = form.formState
  const currentTags = parseTags(form.watch('tags') ?? '')
  const suggestions = knownTags.filter((t) => !currentTags.includes(t)).slice(0, 8)
  const hasReminder = form.watch('hasReminder')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{note ? 'Заметка' : 'Новая заметка'}</DialogTitle>
          <DialogDescription className="sr-only">Название, текст, предмет, теги и напоминание</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <Input
            placeholder="Заголовок"
            className="h-12 border-none bg-muted/50 text-lg font-semibold shadow-none"
            {...form.register('title')}
            aria-label="Заголовок"
            aria-invalid={!!errors.title}
          />
          {errors.title && <p className="-mt-2 text-sm text-destructive">{errors.title.message}</p>}

          <Textarea
            placeholder="Текст"
            className="min-h-40 border-none bg-muted/50 shadow-none"
            {...form.register('content')}
            aria-label="Текст"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Предмет">
              <Select value={form.watch('subjectId')} onValueChange={(v) => form.setValue('subjectId', v)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Без предмета</SelectItem>
                  {subjectOutside && note?.subjectId && (
                    <SelectItem value={note.subjectId}>Предмет из другого семестра</SelectItem>
                  )}
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Теги" htmlFor="note-tags" hint="Через запятую">
              <Input id="note-tags" placeholder="экзамен, формулы" {...form.register('tags')} />
            </FormField>
          </div>

          {suggestions.length > 0 && (
            <div className="-mt-2 flex flex-wrap gap-1.5">
              {suggestions.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => form.setValue('tags', [...currentTags, t].join(', '))}
                  className="cursor-pointer rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  + #{t}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-3 rounded-xl bg-muted/50 p-3">
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
              <span className="flex items-center gap-2">
                <Pin className="size-4 text-muted-foreground" /> Закрепить сверху
              </span>
              <Switch checked={form.watch('pinned')} onCheckedChange={(c) => form.setValue('pinned', c)} />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
              <span className="flex items-center gap-2">
                <Bell className="size-4 text-muted-foreground" /> Напомнить
              </span>
              <Switch checked={hasReminder} onCheckedChange={(c) => form.setValue('hasReminder', c)} />
            </label>
            {hasReminder && (
              <div className="grid grid-cols-2 gap-3">
                <Input type="date" aria-label="Дата напоминания" {...form.register('reminderDate')} aria-invalid={!!errors.reminderDate} />
                <Input type="time" aria-label="Время напоминания" {...form.register('reminderTime')} />
                <p className="col-span-2 text-xs text-muted-foreground">
                  Заметка появится в «Ближайших» на главной и в календаре.
                </p>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            {note ? (
              <ConfirmDialog
                title="Удалить заметку?"
                description="Отменить будет нельзя"
                confirmLabel="Удалить"
                destructive
                onConfirm={() => remove.mutate(note.id, { onSuccess: () => onOpenChange(false) })}
                trigger={
                  <Button type="button" variant="ghost" className="text-muted-foreground hover:text-destructive">
                    <Trash2 /> Удалить
                  </Button>
                }
              />
            ) : (
              <span />
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Отмена
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                Сохранить
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
