import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Camera, Check, Loader2, LogOut, Pencil, Trash2, X } from 'lucide-react'
import { UserAvatar } from '@/components/common/UserAvatar'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DISPLAY_NAME_MAX, useAuth } from '@/app/auth/AuthProvider'
import { isRemoteMode } from '@/data'

export function AccountSection() {
  const { user, displayName, updateDisplayName, avatarUrl, uploadAvatar, removeAvatar, signOut } = useAuth()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(displayName ?? '')
  const [busy, setBusy] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editing) setName(displayName ?? '')
  }, [displayName, editing])

  if (!isRemoteMode || !user) return null

  const trimmed = name.trim()
  const canSave = trimmed.length > 0 && trimmed !== displayName

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!canSave) return
    setBusy(true)
    try {
      await updateDisplayName(trimmed)
      toast.success('Имя сохранено')
      setEditing(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось сохранить имя')
    } finally {
      setBusy(false)
    }
  }

  async function onPhotoChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoBusy(true)
    try {
      await uploadAvatar(file)
      toast.success('Фото профиля обновлено')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось загрузить фото')
    } finally {
      setPhotoBusy(false)
    }
  }

  async function onRemovePhoto() {
    setPhotoBusy(true)
    try {
      await removeAvatar()
      toast.success('Фото удалено')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Не удалось удалить фото')
    } finally {
      setPhotoBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Аккаунт</CardTitle>
        <CardDescription>Данные хранятся на сервере и одинаковы на всех твоих устройствах</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={photoBusy}
            aria-label="Загрузить фото профиля"
            className="group relative shrink-0 cursor-pointer rounded-full focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
          >
            <UserAvatar url={avatarUrl} name={displayName ?? user.email ?? '?'} className="size-16 text-2xl" />
            <span
              className={`absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white transition-opacity ${
                photoBusy ? 'opacity-100' : 'opacity-60 md:opacity-0 md:group-hover:opacity-100'
              }`}
            >
              {photoBusy ? <Loader2 className="size-5 animate-spin" /> : <Camera className="size-5" />}
            </span>
          </button>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={onPhotoChosen} />

          {editing ? (
            <form onSubmit={save} className="flex min-w-0 flex-1 items-center gap-2">
              <Input
                autoFocus
                aria-label="Имя"
                placeholder="Как тебя называть?"
                value={name}
                maxLength={DISPLAY_NAME_MAX}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
                className="min-w-0 flex-1"
              />
              <Button type="submit" size="icon" aria-label="Сохранить имя" disabled={!canSave || busy}>
                {busy ? <Loader2 className="animate-spin" /> : <Check />}
              </Button>
              <Button type="button" variant="ghost" size="icon" aria-label="Отмена" onClick={() => setEditing(false)}>
                <X />
              </Button>
            </form>
          ) : (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className={displayName ? 'truncate font-semibold' : 'truncate text-muted-foreground italic'}>
                  {displayName ?? 'Имя не указано'}
                </span>
                <Button variant="ghost" size="icon-sm" aria-label="Изменить имя" onClick={() => setEditing(true)}>
                  <Pencil />
                </Button>
              </div>
              <div className="truncate text-sm text-muted-foreground">{user.email}</div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => fileInput.current?.click()} disabled={photoBusy}>
              <Camera /> {avatarUrl ? 'Сменить фото' : 'Загрузить фото'}
            </Button>
            {avatarUrl && (
              <ConfirmDialog
                title="Удалить фото профиля?"
                confirmLabel="Удалить"
                destructive
                onConfirm={() => void onRemovePhoto()}
                trigger={
                  <Button variant="ghost" disabled={photoBusy} className="text-muted-foreground hover:text-destructive">
                    <Trash2 /> Удалить фото
                  </Button>
                }
              />
            )}
          </div>
          <ConfirmDialog
            title="Выйти из аккаунта?"
            description="Данные останутся на сервере. Копия для офлайн-просмотра на этом устройстве будет удалена."
            confirmLabel="Выйти"
            onConfirm={() => void signOut()}
            trigger={
              <Button variant="outline">
                <LogOut /> Выйти
              </Button>
            }
          />
        </div>
      </CardContent>
    </Card>
  )
}
