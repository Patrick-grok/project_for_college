import { GraduationCap } from 'lucide-react'
import { cn } from '@/lib/utils'

export function AppLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <GraduationCap className="size-[18px]" strokeWidth={1.75} />
      </div>
      <div className={cn('leading-tight', compact && 'hidden min-[400px]:block')}>
        <div className="font-semibold">Учёба</div>
        {!compact && <div className="text-xs text-muted-foreground">дашборд успеваемости</div>}
      </div>
    </div>
  )
}
