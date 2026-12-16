import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CloudUpload, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { data, isRemoteMode } from '@/data'
import { createDexieDataSource } from '@/data/dexie/dexieDataSource'
import { AppDatabase } from '@/data/dexie/db'

const localSource = () => createDexieDataSource(new AppDatabase())

export function MigrationSection() {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)

  const { data: summary } = useQuery({
    queryKey: ['local-legacy-data'],
    enabled: isRemoteMode,
    queryFn: async () => {
      try {
        const backup = await localSource().exportAll()
        return backup.semesters.length ? backup : null
      } catch {
        return null
      }
    },
  })

  if (!isRemoteMode || !summary) return null

  async function migrate() {
    if (!summary) return
    setBusy(true)
    try {
      await data.replaceAll(summary)
      await queryClient.invalidateQueries()
      toast.success('Данные перенесены в аккаунт')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Не удалось перенести данные')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="ring-1 ring-primary/30">
      <CardHeader>
        <CardTitle>Данные из этого браузера</CardTitle>
        <CardDescription>
          В браузере остались данные из прошлой (локальной) версии: семестров {summary.semesters.length}, предметов{' '}
          {summary.subjects.length}, КТ {summary.controlPoints.length}, событий {summary.events.length}, заметок{' '}
          {summary.notes.length}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ConfirmDialog
          title="Перенести данные в аккаунт?"
          description="Текущие данные аккаунта будут ЗАМЕНЕНЫ данными из этого браузера. Если в аккаунте уже есть что-то важное — сначала скачай резервную копию."
          confirmLabel="Перенести"
          onConfirm={migrate}
          trigger={
            <Button disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <CloudUpload />} Перенести в аккаунт
            </Button>
          }
        />
      </CardContent>
    </Card>
  )
}
