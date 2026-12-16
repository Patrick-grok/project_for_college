import { BookOpen } from 'lucide-react'
import { defineModule } from '@/core/module'
import { lazyComponent, lazyRoute } from '@/core/lazy'
import { subjectsAgendaProvider, subjectsAttentionProvider } from './providers'

export const subjectsModule = defineModule({
  id: 'subjects',
  title: 'Предметы',
  routes: [
    { path: 'subjects', lazy: lazyRoute(() => import('./pages/SubjectsPage'), 'SubjectsPage') },
    { path: 'subjects/:id', lazy: lazyRoute(() => import('./pages/SubjectDetailPage'), 'SubjectDetailPage') },
  ],
  nav: [{ path: '/subjects', label: 'Предметы', icon: BookOpen, order: 10, mobile: true }],
  dashboardWidgets: [
    {
      id: 'average-grade',
      order: 1,
      span: 1,
      component: lazyComponent(() => import('./widgets/AverageGradeWidget'), 'AverageGradeWidget'),
    },
    {
      id: 'performance-mini-chart',
      order: 20,
      span: 2,
      component: lazyComponent(() => import('./widgets/PerformanceMiniChartWidget'), 'PerformanceMiniChartWidget'),
    },
  ],
  attentionProviders: [subjectsAttentionProvider],
  agendaProviders: [subjectsAgendaProvider],
})
