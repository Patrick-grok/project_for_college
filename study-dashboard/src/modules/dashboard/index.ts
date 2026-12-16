import { LayoutDashboard } from 'lucide-react'
import { defineModule } from '@/core/module'
import { DashboardPage } from './DashboardPage'
import { SemesterOverviewWidget } from './widgets/SemesterOverviewWidget'
import { AttentionWidget } from './widgets/AttentionWidget'

export const dashboardModule = defineModule({
  id: 'dashboard',
  title: 'Главная',
  routes: [{ index: true, Component: DashboardPage }],
  nav: [{ path: '/', label: 'Главная', icon: LayoutDashboard, order: 0, mobile: true }],
  dashboardWidgets: [
    { id: 'semester-overview', order: 0, span: 2, component: SemesterOverviewWidget },
    { id: 'attention', order: 10, span: 1, component: AttentionWidget },
  ],
})
