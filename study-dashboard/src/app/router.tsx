import { createBrowserRouter, Link } from 'react-router'
import { Loader2, SearchX } from 'lucide-react'
import { modules } from './modules'
import { AppShell } from './layout/AppShell'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/button'

function NotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="Страница не найдена"
      description="Возможно, раздел ещё не создан или адрес набран с ошибкой"
      action={
        <Button asChild variant="outline">
          <Link to="/">На главную</Link>
        </Button>
      }
    />
  )
}

export const router = createBrowserRouter([
  {
    path: '/',
    Component: AppShell,
    HydrateFallback: () => (
      <div className="flex min-h-dvh items-center justify-center text-muted-foreground">
        <Loader2 className="size-6 animate-spin" />
      </div>
    ),
    children: [...modules.flatMap((m) => m.routes ?? []), { path: '*', Component: NotFound }],
  },
])
