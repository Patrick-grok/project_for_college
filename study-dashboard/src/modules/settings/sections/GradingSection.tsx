import { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { GradeBadge } from '@/components/common/GradeBadge'
import { DEFAULT_SETTINGS, type GradeThresholds } from '@/data'
import { validateThresholds } from '@/core/grading'
import { useSettings, useUpdateSettings } from '@/hooks/useSettings'

const GRADES = [5, 4, 3] as const

export function GradingSection() {
  const { data: settings } = useSettings()
  const update = useUpdateSettings('Пороги оценок сохранены')
  const [values, setValues] = useState<GradeThresholds | null>(null)

  useEffect(() => {
    if (settings) setValues(settings.gradeThresholds)
  }, [settings])

  if (!values || !settings) return null

  const error = validateThresholds(values)
  const changed = JSON.stringify(values) !== JSON.stringify(settings.gradeThresholds)

  const ranges = [
    { grade: 5 as const, text: `${values[5]}–100%` },
    { grade: 4 as const, text: `${values[4]}–${values[5]}%` },
    { grade: 3 as const, text: `${values[3]}–${values[4]}%` },
    { grade: 2 as const, text: `меньше ${values[3]}%` },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Оценивание</CardTitle>
        <CardDescription>
          Оценка считается от процента «набрано / доступно». Укажи, с какого процента начинается каждая оценка.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="grid grid-cols-3 gap-3">
          {GRADES.map((g) => (
            <div key={g} className="flex flex-col gap-2">
              <Label htmlFor={`threshold-${g}`} className="flex items-center gap-2">
                <GradeBadge grade={g} size="sm" /> от, %
              </Label>
              <Input
                id={`threshold-${g}`}
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                value={Number.isNaN(values[g]) ? '' : values[g]}
                onChange={(e) => setValues({ ...values, [g]: e.target.valueAsNumber })}
                aria-invalid={!!error}
              />
            </div>
          ))}
        </div>

        {error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {ranges.map((r) => (
              <span key={r.grade} className="flex items-center gap-2 rounded-full bg-muted/60 py-1 pr-3 pl-1 text-sm">
                <GradeBadge grade={r.grade} size="sm" />
                {r.text}
              </span>
            ))}
          </div>
        )}
      </CardContent>
      <CardFooter className="flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={() => setValues(DEFAULT_SETTINGS.gradeThresholds)}>
          <RotateCcw /> По умолчанию
        </Button>
        <Button
          disabled={!!error || !changed || update.isPending}
          onClick={() => update.mutate({ gradeThresholds: values })}
        >
          Сохранить
        </Button>
      </CardFooter>
    </Card>
  )
}
