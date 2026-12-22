import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { connectUserData, disconnectUserData, isRemoteMode } from '@/data'
import { supabase } from '@/data/supabase/client'
import { prepareAvatar } from '@/lib/image'
import { disablePush } from '@/lib/push'

type Status = 'loading' | 'signedOut' | 'signedIn'

interface AuthContextValue {
  status: Status
  user: User | null
  displayName: string | null
  signIn(email: string, password: string): Promise<void>
  signUp(email: string, password: string, inviteCode: string, displayName?: string): Promise<'ok' | 'confirm-email'>
  updateDisplayName(name: string): Promise<void>
  avatarUrl: string | null
  uploadAvatar(file: File): Promise<void>
  removeAvatar(): Promise<void>
  signOut(): Promise<void>
}

function storageErrorMessage(msg: string): string {
  if (/bucket not found|row-level security|violates|unauthorized/i.test(msg)) {
    return 'Хранилище фото не настроено — выполни supabase/schema.sql в Supabase ещё раз'
  }
  if (/payload too large|maximum allowed size/i.test(msg)) return 'Фото слишком большое'
  if (/failed to fetch|network/i.test(msg)) return 'Нет подключения к интернету'
  return msg
}

export const DISPLAY_NAME_MAX = 40

const AuthContext = createContext<AuthContextValue | null>(null)

export function authErrorMessage(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error)
  if (/invalid login credentials/i.test(msg)) return 'Неверная почта или пароль'
  if (/email not confirmed/i.test(msg)) return 'Почта не подтверждена — открой ссылку из письма'
  if (/already registered|already exists/i.test(msg)) return 'Эта почта уже зарегистрирована — войди'
  if (/database error saving new user|invalid_invite_code/i.test(msg)) return 'Код приглашения неверный или уже использован'
  if (/password should be at least|weak password/i.test(msg)) return 'Пароль слишком короткий — минимум 6 символов'
  if (/invalid email|unable to validate email/i.test(msg)) return 'Проверь адрес почты'
  if (/rate limit|too many/i.test(msg)) return 'Слишком много попыток — подожди минуту'
  if (/failed to fetch|network/i.test(msg)) return 'Нет подключения к интернету'
  return msg
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(isRemoteMode ? 'loading' : 'signedIn')
  const [user, setUser] = useState<User | null>(null)
  const connectedId = useRef<string | null>(null)

  useEffect(() => {
    if (!supabase) return

    const apply = (next: User | null) => {
      if (next && next.id !== connectedId.current) {
        connectUserData(next.id)
        connectedId.current = next.id
      }
      if (!next) connectedId.current = null
      setUser(next)
      setStatus(next ? 'signedIn' : 'signedOut')
    }

    supabase.auth.getSession().then(({ data }) => apply(data.session?.user ?? null))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => apply(session?.user ?? null))
    return () => sub.subscription.unsubscribe()
  }, [])

  const rawName = user?.user_metadata?.display_name
  const displayName = typeof rawName === 'string' && rawName.trim() ? rawName.trim() : null
  const rawAvatar = user?.user_metadata?.avatar_url
  const avatarUrl = typeof rawAvatar === 'string' && rawAvatar ? rawAvatar : null

  const avatarPath = () => `${user!.id}/avatar`

  const value: AuthContextValue = {
    status,
    user,
    displayName,
    avatarUrl,
    async uploadAvatar(file) {
      const blob = await prepareAvatar(file)
      const bucket = supabase!.storage.from('avatars')
      const { error } = await bucket.upload(avatarPath(), blob, {
        upsert: true,
        contentType: blob.type,
        cacheControl: '3600',
      })
      if (error) throw new Error(storageErrorMessage(error.message))
      const url = `${bucket.getPublicUrl(avatarPath()).data.publicUrl}?v=${Date.now()}`
      const { data, error: updateError } = await supabase!.auth.updateUser({ data: { avatar_url: url } })
      if (updateError) throw new Error(authErrorMessage(updateError))
      if (data.user) setUser(data.user)
    },
    async removeAvatar() {
      const { error } = await supabase!.storage.from('avatars').remove([avatarPath()])
      if (error) throw new Error(storageErrorMessage(error.message))
      const { data, error: updateError } = await supabase!.auth.updateUser({ data: { avatar_url: null } })
      if (updateError) throw new Error(authErrorMessage(updateError))
      if (data.user) setUser(data.user)
    },
    async signIn(email, password) {
      const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password })
      if (error) throw new Error(authErrorMessage(error))
    },
    async signUp(email, password, inviteCode, name) {
      const { data, error } = await supabase!.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            invite_code: inviteCode.trim().toUpperCase(),
            ...(name?.trim() ? { display_name: name.trim().slice(0, DISPLAY_NAME_MAX) } : {}),
          },
        },
      })
      if (error) throw new Error(authErrorMessage(error))
      return data.session ? 'ok' : 'confirm-email'
    },
    async updateDisplayName(name) {
      const clean = name.trim().slice(0, DISPLAY_NAME_MAX)
      const { data, error } = await supabase!.auth.updateUser({ data: { display_name: clean } })
      if (error) throw new Error(authErrorMessage(error))
      if (data.user) setUser(data.user)
    },
    async signOut() {
      const id = user?.id
      await disablePush().catch(console.error)
      await supabase!.auth.signOut()
      if (id) await disconnectUserData(id)
    },
  }

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth нужно вызывать внутри <AuthProvider>')
  return ctx
}
