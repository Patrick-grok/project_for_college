import { useLocation, useOutlet } from 'react-router'
import { motion } from 'motion/react'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'
import { MobileHeader } from './MobileHeader'
import { OfflineBanner } from '@/components/common/OfflineBanner'

export function AppShell() {
  const location = useLocation()
  const outlet = useOutlet()

  return (
    <div className="min-h-dvh">
      <Sidebar />
      <MobileHeader />

      <main className="pb-safe-nav md:pb-page md:pl-sidebar">
        <div className="mx-auto w-full max-w-[1440px] px-page pt-4 md:pt-page">
          <OfflineBanner />
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {outlet}
          </motion.div>
        </div>
      </main>

      <BottomNav />
    </div>
  )
}
