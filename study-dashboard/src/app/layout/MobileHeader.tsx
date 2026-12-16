import { Link } from 'react-router'
import { isRemoteMode } from '@/data'
import { useAuth } from '@/app/auth/AuthProvider'
import { UserAvatar } from '@/components/common/UserAvatar'
import { AppLogo } from './AppLogo'
import { SemesterSwitcher } from './SemesterSwitcher'
import { ThemeToggle } from './ThemeToggle'

export function MobileHeader() {
  const { user, displayName, avatarUrl } = useAuth()

  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:hidden">
      <div className="flex h-14 items-center gap-2 px-page">
        <AppLogo compact />
        <div className="min-w-0 flex-1">
          <SemesterSwitcher compact />
        </div>
        <ThemeToggle />
        {isRemoteMode && user && (
          <Link to="/settings" aria-label="Профиль и настройки" className="rounded-full">
            <UserAvatar url={avatarUrl} name={displayName ?? user.email ?? '?'} className="size-8 text-xs" />
          </Link>
        )}
      </div>
    </header>
  )
}
