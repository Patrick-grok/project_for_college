import { z } from 'zod'

export const BACKUP_APP_ID = 'study-dashboard'
export const BACKUP_FORMAT_VERSION = 1

const id = z.string().min(1)
const timestamps = { createdAt: z.string(), updatedAt: z.string() }

const semesterSchema = z.object({
  id,
  name: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  ...timestamps,
})

const subjectSchema = z.object({
  id,
  semesterId: id,
  name: z.string(),
  teachers: z.array(z.string()),
  controlType: z.enum(['exam', 'credit', 'diff_credit']).nullable(),
  attendance: z.object({ attended: z.number().min(0), total: z.number().min(0) }),
  order: z.number(),
  ...timestamps,
})

const controlPointSchema = z.object({
  id,
  subjectId: id,
  title: z.string(),
  date: z.string(),
  maxScore: z.number().min(0),
  score: z.number().min(0).nullable(),
  ...timestamps,
})

const studyEventSchema = z.object({
  id,
  semesterId: id,
  subjectId: id.nullable(),
  type: z.enum(['deadline', 'exam', 'coursework', 'other']),
  title: z.string(),
  date: z.string(),
  time: z.string().nullable(),
  description: z.string(),
  done: z.boolean(),
  ...timestamps,
})

const noteSchema = z.object({
  id,
  title: z.string(),
  content: z.string(),
  subjectId: id.nullable(),
  tags: z.array(z.string()),
  pinned: z.boolean(),
  reminderAt: z.string().nullable(),
  ...timestamps,
})

const settingsSchema = z.object({
  activeSemesterId: id,
  gradeThresholds: z.object({ 5: z.number(), 4: z.number(), 3: z.number() }),
  urgentDays: z.number(),
  upcomingCount: z.number(),
  attendanceWarnPercent: z.number(),
})

const backupDataSchema = z.object({
  semesters: z.array(semesterSchema).min(1, 'В копии нет ни одного семестра'),
  subjects: z.array(subjectSchema),
  controlPoints: z.array(controlPointSchema),
  events: z.array(studyEventSchema),
  notes: z.array(noteSchema),
  settings: settingsSchema,
})

const backupFileSchema = z.object({
  app: z.literal(BACKUP_APP_ID),
  formatVersion: z.number(),
  exportedAt: z.string(),
  data: backupDataSchema,
})

export type BackupData = z.infer<typeof backupDataSchema>
export type BackupFile = z.infer<typeof backupFileSchema>

export function createBackupFile(data: BackupData): BackupFile {
  return {
    app: BACKUP_APP_ID,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  }
}

export function parseBackup(json: string): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    throw new Error('Файл не является корректным JSON')
  }

  const result = backupFileSchema.safeParse(raw)
  if (!result.success) {
    const first = result.error.issues[0]
    const where = first?.path.join('.') || 'файл'
    throw new Error(`Файл не похож на резервную копию (${where}: ${first?.message ?? 'ошибка'})`)
  }
  if (result.data.formatVersion > BACKUP_FORMAT_VERSION) {
    throw new Error('Копия создана более новой версией приложения — обнови приложение')
  }

  const { data } = result.data
  if (!data.semesters.some((s) => s.id === data.settings.activeSemesterId)) {
    throw new Error('В копии не найден активный семестр')
  }
  return result.data
}

export function downloadBackup(file: BackupFile) {
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const date = file.exportedAt.slice(0, 10)
  a.href = url
  a.download = `uchyoba-backup-${date}.json`
  a.click()
  URL.revokeObjectURL(url)
}
