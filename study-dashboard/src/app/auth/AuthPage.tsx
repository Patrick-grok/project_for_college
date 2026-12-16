import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FormField } from '@/components/common/FormField'
import { AppLogo } from '@/app/layout/AppLogo'
import { DISPLAY_NAME_MAX, useAuth } from './AuthProvider'

type Mode = 'signin' | 'signup'

export function AuthPage() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [invite, setInvite] = useState('')
  const [name, setName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setInfo(null)
    if (mode === 'signup' && password.length < 6) return setError('Пароль — минимум 6 символов')
    if (mode === 'signup' && !invite.trim()) return setError('Введи код приглашения')
    setBusy(true)
    try {
      if (mode === 'signin') await signIn(email, password)
      else if ((await signUp(email, password, invite, name)) === 'confirm-email') {
        setInfo('Аккаунт создан. Открой письмо от Supabase, подтверди почту и войди')
        setMode('signin')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden p-page">

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-sm"
      >
        <div className="mb-6 flex justify-center">
          <AppLogo />
        </div>
        <Card>
          <CardContent className="flex flex-col gap-5">
            <Tabs value={mode} onValueChange={(v) => { setMode(v as Mode); setError(null) }}>
              <TabsList className="w-full">
                <TabsTrigger value="signin" className="flex-1">Вход</TabsTrigger>
                <TabsTrigger value="signup" className="flex-1">Регистрация</TabsTrigger>
              </TabsList>
            </Tabs>

            <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
              {mode === 'signup' && (
                <FormField label="Имя" htmlFor="auth-name" hint="Необязательно — можно указать позже в настройках">
                  <Input
                    id="auth-name"
                    autoComplete="given-name"
                    maxLength={DISPLAY_NAME_MAX}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </FormField>
              )}

              <FormField label="Почта" htmlFor="auth-email">
                <Input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </FormField>

              <FormField label="Пароль" htmlFor="auth-password" hint={mode === 'signup' ? 'Минимум 6 символов' : undefined}>
                <div className="relative">
                  <Input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </FormField>

              {mode === 'signup' && (
                <FormField label="Код приглашения" htmlFor="auth-invite" hint="Код выдаёт владелец приложения">
                  <Input
                    id="auth-invite"
                    autoComplete="off"
                    value={invite}
                    onChange={(e) => setInvite(e.target.value.toUpperCase())}
                    className="font-mono tracking-wider uppercase"
                  />
                </FormField>
              )}

              {error && <p className="rounded-xl bg-grade-2-soft p-3 text-sm text-grade-2">{error}</p>}
              {info && <p className="rounded-xl bg-grade-5-soft p-3 text-sm">{info}</p>}

              <Button type="submit" size="lg" disabled={busy || !email || !password}>
                {busy && <Loader2 className="animate-spin" />}
                {mode === 'signin' ? 'Войти' : 'Создать аккаунт'}
              </Button>
            </form>
          </CardContent>
        </Card>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          У каждого пользователя свои данные — другие их не видят
        </p>
      </motion.div>
    </div>
  )
}
