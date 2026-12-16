import { NavLink } from 'react-router'
import { motion } from 'motion/react'
import { getNavItems } from '@/core/registry'
import { cn } from '@/lib/utils'
import { AppLogo } from './AppLogo'
import { SemesterSwitcher } from './SemesterSwitcher'
import { ThemeToggle } from './ThemeToggle'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { isRemoteMode } from '@/data'
import { useAuth } from '@/app/auth/AuthProvider'
import { UserAvatar } from '@/components/common/UserAvatar'

export function Sidebar() {
  const { user, displayName, avatarUrl, signOut } = useAuth()
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-sidebar flex-col gap-6 border-r border-sidebar-border bg-sidebar p-4 md:flex">
      <div className="px-2 pt-2">
        <AppLogo />
      </div>

      <SemesterSwitcher />

      <nav className="flex flex-col gap-0.5">
        {getNavItems().map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              cn(

                'relative flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors duration-150',
                isActive
                  ? 'font-medium text-sidebar-accent-foreground'
                  : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active"
                    className="absolute inset-0 rounded-lg border border-border/70 bg-sidebar-accent"
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  />
                )}
                <item.icon className={cn('relative size-4', isActive && 'text-primary')} strokeWidth={1.75} />
                <span className="relative">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-2">
        {isRemoteMode && user && (
          <div className="flex items-center gap-2 rounded-xl bg-sidebar-accent/40 p-2 text-xs">
            <UserAvatar url={avatarUrl} name={displayName ?? user.email ?? '?'} className="size-8 text-xs" />
            <NavLink to="/settings" className="min-w-0 flex-1 leading-tight hover:text-primary" title="Изменить имя в настройках">
              <span className="block truncate font-medium">{displayName ?? user.email}</span>
              {displayName && <span className="block truncate text-muted-foreground">{user.email}</span>}
            </NavLink>
            <Button variant="ghost" size="icon-sm" aria-label="Выйти" title="Выйти" onClick={() => void signOut()}>
              <LogOut />
            </Button>
          </div>
        )}
        <div className="flex items-center justify-between rounded-xl px-2 text-xs text-muted-foreground">
          <span>Тема</span>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  )
}
