import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, BellOff, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { isRemoteMode } from '@/data'
import { disablePush, enablePush, getPushStatus, type PushStatus } from '@/lib/push'

const HINTS: Record<PushStatus, string> = {
  on: 'Включены на этом устройстве',
  off: 'Выключены на этом устройстве',
  denied: 'Запрещены в браузере. Разреши уведомления для этого сайта в настройках браузера и обнови страницу',
  unsupported: 'Этот браузер не поддерживает уведомления',
}

const QUERY_KEY = ['push-status']

export function NotificationsSection() {
  const queryClient = useQueryClient()
  const { data: status, error } = useQuery({ queryKey: QUERY_KEY, queryFn: getPushStatus, enabled: isRemoteMode })
  const toggle = useMutation({
    mutationFn: () => (status === 'on' ? disablePush() : enablePush()),
    onSuccess: () => toast.success(status === 'on' ? 'Уведомления выключены' : 'Уведомления включены'),
    onError: (e) => toast.error(e.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  })

  if (!isRemoteMode) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Уведомления</CardTitle>
        <CardDescription>
          Напоминания из заметок — в указанное время, о ближайших сроках и КТ — в 9:00 и 17:00. А ещё о новых и удалённых предметах и внесённых баллах
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          {error ? `Не удалось проверить: ${error.message}` : status ? HINTS[status] : 'Проверяем…'}
        </p>
        {(error || status === 'on' || status === 'off') && (
          <Button
            variant={status === 'on' ? 'outline' : 'default'}
            disabled={toggle.isPending}
            onClick={() => toggle.mutate()}
          >
            {toggle.isPending ? <Loader2 className="animate-spin" /> : status === 'on' ? <BellOff /> : <Bell />}
            {status === 'on' ? 'Выключить' : 'Включить уведомления'}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
