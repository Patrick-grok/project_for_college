import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/common/FormField'
import { AppLogo } from '@/app/layout/AppLogo'
import { data, DEFAULT_SETTINGS } from '@/data'
import { SEED_SEMESTER, SEED_SUBJECTS } from '@/data/seed'

export function OnboardingPage({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState(SEED_SEMESTER.name)
  const [start, setStart] = useState(SEED_SEMESTER.startDate)
  const [end, setEnd] = useState(SEED_SEMESTER.endDate)
  const [useTemplate, setUseTemplate] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !start || !end) return setError('Заполни название и даты')
    if (end <= start) return setError('Окончание должно быть позже начала')
    setBusy(true)
    setError(null)
    try {
      const semester = await data.semesters.create({ name: name.trim(), startDate: start, endDate: end })
      if (useTemplate) {
        for (const [index, s] of SEED_SUBJECTS.entries()) {
          await data.subjects.create({
            ...s,
            semesterId: semester.id,
            controlType: null,
            attendance: { attended: 0, total: 0 },
            order: index,
          })
        }
      }
      await data.settings.update({ ...DEFAULT_SETTINGS, activeSemesterId: semester.id })
      onDone()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center p-page">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        <div className="mb-6 flex justify-center">
          <AppLogo />
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Первый семестр
            </CardTitle>
            <CardDescription>Название и даты можно поменять потом в настройках</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
              <FormField label="Семестр" htmlFor="ob-name">
                <Input id="ob-name" value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Начало" htmlFor="ob-start">
                  <Input id="ob-start" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
                </FormField>
                <FormField label="Окончание" htmlFor="ob-end">
                  <Input id="ob-end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
                </FormField>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-muted/60 p-3 text-sm">
                <Checkbox checked={useTemplate} onCheckedChange={(c) => setUseTemplate(c === true)} className="mt-0.5" />
                <span>
                  Добавить предметы группы ({SEED_SUBJECTS.length} шт.)
                  <span className="block text-muted-foreground">
                    DevOps, Алгоритмы, Английский, React, Node.js… Лишние можно удалить.
                  </span>
                </span>
              </label>

              {error && <p className="rounded-xl bg-grade-2-soft p-3 text-sm text-grade-2">{error}</p>}

              <Button type="submit" size="lg" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />}
                Начать
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
