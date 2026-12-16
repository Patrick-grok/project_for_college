import { useEffect, useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router'
import { Loader2, WifiOff } from 'lucide-react'
import { data, isRemoteMode } from '@/data'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ThemeProvider } from './theme/ThemeProvider'
import { AuthProvider, useAuth } from './auth/AuthProvider'
import { AuthPage } from './auth/AuthPage'
import { OnboardingPage } from './onboarding/OnboardingPage'
import { router } from './router'

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: Infinity,
        refetchOnWindowFocus: false,
        networkMode: 'always',
        retry: 1,
      },
      mutations: { networkMode: 'always' },
    },
  })
}

function FullScreen({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh items-center justify-center p-6 text-center text-muted-foreground">{children}</div>
}

type Phase = 'loading' | 'onboarding' | 'offline-empty' | 'ready' | Error

function DataApp() {
  const [queryClient] = useState(createQueryClient)
  const [phase, setPhase] = useState<Phase>('loading')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        await data.init()
        const empty = await data.isEmpty()
        if (cancelled) return
        if (!empty) setPhase('ready')
        else setPhase(navigator.onLine ? 'onboarding' : 'offline-empty')
      } catch (e) {
        if (!cancelled) setPhase(e instanceof Error ? e : new Error(String(e)))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  let content: ReactNode
  if (phase === 'ready') content = <RouterProvider router={router} />
  else if (phase === 'onboarding') content = <OnboardingPage onDone={() => setPhase('ready')} />
  else if (phase === 'offline-empty')
    content = (
      <FullScreen>
        <div className="flex flex-col items-center gap-2">
          <WifiOff className="size-8" />
          <p className="font-medium text-foreground">Нет интернета</p>
          <p className="text-sm">На этом устройстве ещё нет сохранённых данных. Подключись к сети один раз.</p>
        </div>
      </FullScreen>
    )
  else if (phase === 'loading')
    content = (
      <FullScreen>
        <Loader2 className="size-6 animate-spin" />
      </FullScreen>
    )
  else
    content = (
      <FullScreen>
        <div>
          <p className="font-semibold text-foreground">Не удалось загрузить данные</p>
          <p className="text-sm">{phase.message}</p>
        </div>
      </FullScreen>
    )

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>{content}</TooltipProvider>
    </QueryClientProvider>
  )
}

function AuthGate() {
  const { status, user } = useAuth()
  if (!isRemoteMode) return <DataApp />
  if (status === 'loading')
    return (
      <FullScreen>
        <Loader2 className="size-6 animate-spin" />
      </FullScreen>
    )
  if (status === 'signedOut' || !user) return <AuthPage />
  return <DataApp key={user.id} />
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AuthGate />
        <Toaster position="top-center" />
      </AuthProvider>
    </ThemeProvider>
  )
}
