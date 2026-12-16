import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Download, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { buttonVariants } from '@/components/ui/button'
import { data, isRemoteMode } from '@/data'
import { createBackupFile, downloadBackup, parseBackup, type BackupFile } from '@/data/backup'
import { formatDate } from '@/core/dates'

export function BackupSection() {
  const fileInput = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const [pending, setPending] = useState<BackupFile | null>(null)

  async function handleExport() {
    const file = createBackupFile(await data.exportAll())
    downloadBackup(file)
    toast.success('Резервная копия сохранена')
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setPending(parseBackup(await file.text()))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось прочитать файл')
    }
  }

  async function confirmImport() {
    if (!pending) return
    try {
      await data.replaceAll(pending.data)
      await queryClient.invalidateQueries()
      toast.success('Данные восстановлены из копии')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ошибка импорта')
    } finally {
      setPending(null)
    }
  }

  const d = pending?.data

  return (
    <Card>
      <CardHeader>
        <CardTitle>Резервная копия</CardTitle>
        <CardDescription>
          {isRemoteMode
            ? 'Данные хранятся на сервере, но бесплатный тариф не делает автоматических копий. Скачивай файл время от времени — на всякий случай.'
            : 'Данные хранятся только в этом браузере. Сохраняй копию время от времени — и для переноса на другое устройство.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button onClick={handleExport}>
          <Download /> Скачать копию (JSON)
        </Button>
        <Button variant="outline" onClick={() => fileInput.current?.click()}>
          <Upload /> Восстановить из файла
        </Button>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={handleFile} />
      </CardContent>

      <AlertDialog open={!!pending} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Заменить все данные?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex flex-col gap-2">
                <p>
                  Копия от {pending && formatDate(pending.exportedAt.slice(0, 10))}. Текущие данные будут полностью
                  заменены — это нельзя отменить.
                </p>
                {d && (
                  <p>
                    Семестров: {d.semesters.length}, предметов: {d.subjects.length}, КТ: {d.controlPoints.length},
                    событий: {d.events.length}, заметок: {d.notes.length}.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction className={buttonVariants({ variant: 'destructive' })} onClick={confirmImport}>
              Заменить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
