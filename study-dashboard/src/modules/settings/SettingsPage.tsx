import { Suspense } from 'react'
import { getSettingsSections } from '@/core/registry'
import { PageHeader } from '@/components/common/PageHeader'
import { Reveal } from '@/components/common/Reveal'
import { Skeleton } from '@/components/ui/skeleton'
import { isRemoteMode } from '@/data'

export function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Настройки"
        description={isRemoteMode ? 'Профиль, оформление, семестры и резервная копия' : 'Оформление, семестры и резервная копия'}
      />
      <div className="flex max-w-3xl flex-col gap-section">
        {getSettingsSections().map((s, i) => (
          <Reveal key={s.id} index={i} className="empty:hidden">
            <Suspense fallback={<Skeleton className="h-32 rounded-2xl" />}>
              <s.component />
            </Suspense>
          </Reveal>
        ))}
      </div>
    </>
  )
}
