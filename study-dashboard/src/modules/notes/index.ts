import { StickyNote } from 'lucide-react'
import { defineModule } from '@/core/module'
import { lazyComponent, lazyRoute } from '@/core/lazy'
import { notesAgendaProvider } from './providers'

export const notesModule = defineModule({
  id: 'notes',
  title: 'Заметки',
  routes: [{ path: 'notes', lazy: lazyRoute(() => import('./pages/NotesPage'), 'NotesPage') }],
  nav: [{ path: '/notes', label: 'Заметки', icon: StickyNote, order: 30, mobile: true }],
  dashboardWidgets: [
    {
      id: 'recent-notes',
      order: 25,
      span: 1,
      component: lazyComponent(() => import('./widgets/RecentNotesWidget'), 'RecentNotesWidget'),
    },
  ],
  agendaProviders: [notesAgendaProvider],
})
