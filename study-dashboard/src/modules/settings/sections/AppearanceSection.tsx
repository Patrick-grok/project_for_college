import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useTheme } from '@/app/theme/ThemeProvider'
import { THEME_OPTIONS } from '@/app/layout/ThemeToggle'
import { cn } from '@/lib/utils'

export function AppearanceSection() {
  const { theme, setTheme } = useTheme()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Оформление</CardTitle>
        <CardDescription>Светлая, тёмная или как в системе телефона/компьютера</CardDescription>
      </CardHeader>
      <CardContent>
        <div role="radiogroup" className="grid grid-cols-3 gap-3">
          {THEME_OPTIONS.map((o) => {
            const active = theme === o.value
            return (
              <button
                key={o.value}
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(o.value)}
                className={cn(
                  'flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 p-3 text-sm font-medium transition-[border-color,background-color,color] duration-150',
                  active
                    ? 'border-primary bg-accent text-accent-foreground'
                    : 'border-transparent bg-muted/60 text-muted-foreground hover:bg-muted',
                )}
              >
                <o.icon className="size-5" />
                {o.label}
              </button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
