import { useSyncExternalStore } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { WifiOff } from 'lucide-react'
import { isRemoteMode } from '@/data'

function useOnline() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener('online', cb)
      window.addEventListener('offline', cb)
      return () => {
        window.removeEventListener('online', cb)
        window.removeEventListener('offline', cb)
      }
    },
    () => navigator.onLine,
  )
}

export function OfflineBanner() {
  const online = useOnline()
  const show = isRemoteMode && !online

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="overflow-hidden"
        >
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-grade-3-soft px-4 py-3 text-sm">
            <WifiOff className="size-4 shrink-0 text-grade-3" />
            Нет интернета — показаны сохранённые данные. Изменения станут доступны, когда сеть вернётся.
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
