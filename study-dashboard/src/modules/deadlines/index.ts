import { CalendarDays } from 'lucide-react'
import { defineModule } from '@/core/module'
import { lazyComponent, lazyRoute } from '@/core/lazy'
import { eventsAgendaProvider, eventsAttentionProvider } from './providers'

export const deadlinesModule = defineModule({
  id: 'deadlines',
  title: 'Сроки',
  routes: [{ path: 'deadlines', lazy: lazyRoute(() => import('./pages/DeadlinesPage'), 'DeadlinesPage') }],
  nav: [{ path: '/deadlines', label: 'Сроки', icon: CalendarDays, order: 20, mobile: true }],
  dashboardWidgets: [
    { id: 'upcoming', order: 5, span: 2, component: lazyComponent(() => import('./widgets/UpcomingWidget'), 'UpcomingWidget') },
  ],
  settingsSections: [
    {
      id: 'deadlines',
      order: 16,
      component: lazyComponent(() => import('./DeadlinesSettingsSection'), 'DeadlinesSettingsSection'),
    },
  ],
  agendaProviders: [eventsAgendaProvider],
  attentionProviders: [eventsAttentionProvider],
})
