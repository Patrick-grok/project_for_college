import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

interface UserAvatarProps {
  url: string | null
  name: string
  className?: string
}

export function UserAvatar({ url, name, className }: UserAvatarProps) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [url])

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-primary-foreground uppercase',
        className,
      )}
    >
      {url && !failed ? (
        <img src={url} alt="" className="size-full object-cover" onError={() => setFailed(true)} />
      ) : (
        (name.trim()[0] ?? '?')
      )}
    </div>
  )
}
