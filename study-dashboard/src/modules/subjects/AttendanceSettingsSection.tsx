import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useSettings, useUpdateSettings } from '@/hooks/useSettings'

export function AttendanceSettingsSection() {
  const { data: settings } = useSettings()
  const update = useUpdateSettings('Порог посещаемости сохранён')
  const [value, setValue] = useState('')

  useEffect(() => {
    if (settings) setValue(String(settings.attendanceWarnPercent))
  }, [settings])

  const n = Number(value)
  const valid = value !== '' && Number.isFinite(n) && n >= 0 && n <= 100

  return (
    <Card>
      <CardHeader>
        <CardTitle>Посещаемость</CardTitle>
        <CardDescription>
          Если посещаемость предмета ниже порога — он попадает в «Требует внимания». 100% — показывать при любом пропуске.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (valid) update.mutate({ attendanceWarnPercent: n })
          }}
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="att-warn" className="text-sm font-medium">
              Порог, %
            </label>
            <Input
              id="att-warn"
              type="number"
              min={0}
              max={100}
              className="w-28"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-invalid={!valid}
            />
          </div>
          <Button type="submit" disabled={!valid || n === settings?.attendanceWarnPercent}>
            Сохранить
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
