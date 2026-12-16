import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/common/FormField'
import { useSettings, useUpdateSettings } from '@/hooks/useSettings'

export function DeadlinesSettingsSection() {
  const { data: settings } = useSettings()
  const update = useUpdateSettings('Настройки сроков сохранены')
  const [urgent, setUrgent] = useState('')
  const [count, setCount] = useState('')

  useEffect(() => {
    if (!settings) return
    setUrgent(String(settings.urgentDays))
    setCount(String(settings.upcomingCount))
  }, [settings])

  const u = Number(urgent)
  const c = Number(count)
  const urgentOk = Number.isInteger(u) && u >= 1 && u <= 30
  const countOk = Number.isInteger(c) && c >= 1 && c <= 15
  const changed = settings && (u !== settings.urgentDays || c !== settings.upcomingCount)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Сроки</CardTitle>
        <CardDescription>Подсветка срочных дел и размер блока «Ближайшие» на главной</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <FormField label="«Срочно», если осталось меньше, дней" htmlFor="urgent-days" error={urgentOk ? undefined : 'От 1 до 30'}>
          <Input id="urgent-days" type="number" min={1} max={30} value={urgent} onChange={(e) => setUrgent(e.target.value)} aria-invalid={!urgentOk} />
        </FormField>
        <FormField label="Элементов в «Ближайших»" htmlFor="upcoming-count" error={countOk ? undefined : 'От 1 до 15'}>
          <Input id="upcoming-count" type="number" min={1} max={15} value={count} onChange={(e) => setCount(e.target.value)} aria-invalid={!countOk} />
        </FormField>
      </CardContent>
      <CardFooter className="justify-end">
        <Button
          disabled={!urgentOk || !countOk || !changed}
          onClick={() => update.mutate({ urgentDays: u, upcomingCount: c })}
        >
          Сохранить
        </Button>
      </CardFooter>
    </Card>
  )
}
