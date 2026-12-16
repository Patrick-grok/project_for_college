import { registerSW } from 'virtual:pwa-register'
import { toast } from 'sonner'

export function setupPwa() {
  registerSW({
    immediate: true,
    onOfflineReady() {
      toast.success('Приложение готово работать без интернета')
    },
  })
}
