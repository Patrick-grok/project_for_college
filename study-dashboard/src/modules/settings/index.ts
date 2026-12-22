import { Settings as SettingsIcon } from 'lucide-react'
import { defineModule } from '@/core/module'
import { lazyComponent, lazyRoute } from '@/core/lazy'

export const settingsModule = defineModule({
  id: 'settings',
  title: 'Настройки',
  routes: [{ path: 'settings', lazy: lazyRoute(() => import('./SettingsPage'), 'SettingsPage') }],
  nav: [{ path: '/settings', label: 'Настройки', icon: SettingsIcon, order: 100, mobile: true }],
  settingsSections: [
    { id: 'account', order: -10, component: lazyComponent(() => import('./sections/AccountSection'), 'AccountSection') },
    { id: 'migration', order: -5, component: lazyComponent(() => import('./sections/MigrationSection'), 'MigrationSection') },
    { id: 'appearance', order: 0, component: lazyComponent(() => import('./sections/AppearanceSection'), 'AppearanceSection') },
    {
      id: 'notifications',
      order: 10,
      component: lazyComponent(() => import('./sections/NotificationsSection'), 'NotificationsSection'),
    },
    { id: 'semesters', order: 20, component: lazyComponent(() => import('./sections/SemestersSection'), 'SemestersSection') },
    { id: 'backup', order: 90, component: lazyComponent(() => import('./sections/BackupSection'), 'BackupSection') },
  ],
})
