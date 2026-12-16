export type ID = string

export type ISODate = string

export type ISODateTime = string

export interface Timestamps {
  createdAt: ISODateTime
  updatedAt: ISODateTime
}

export interface Semester extends Timestamps {
  id: ID
  name: string
  startDate: ISODate
  endDate: ISODate
}

export type ControlType = 'exam' | 'credit' | 'diff_credit'

export const CONTROL_TYPE_LABELS: Record<ControlType, string> = {
  exam: 'Экзамен',
  credit: 'Зачёт',
  diff_credit: 'Диф. зачёт',
}

export interface Attendance {
  attended: number
  total: number
}

export interface Subject extends Timestamps {
  id: ID
  semesterId: ID
  name: string
  teachers: string[]
  controlType: ControlType | null
  attendance: Attendance
  order: number
}

export interface ControlPoint extends Timestamps {
  id: ID
  subjectId: ID
  title: string
  date: ISODate
  maxScore: number
  score: number | null
}

export type StudyEventType = 'deadline' | 'exam' | 'coursework' | 'other'

export const STUDY_EVENT_TYPE_LABELS: Record<StudyEventType, string> = {
  deadline: 'Дедлайн',
  exam: 'Экзамен',
  coursework: 'Курсовой',
  other: 'Другое',
}

export interface StudyEvent extends Timestamps {
  id: ID
  semesterId: ID
  subjectId: ID | null
  type: StudyEventType
  title: string
  date: ISODate
  time: string | null
  description: string
  done: boolean
}

export interface Note extends Timestamps {
  id: ID
  title: string
  content: string
  subjectId: ID | null
  tags: string[]
  pinned: boolean
  reminderAt: ISODateTime | null
}

export interface GradeThresholds {
  5: number
  4: number
  3: number
}

export interface Settings {
  activeSemesterId: ID
  gradeThresholds: GradeThresholds
  urgentDays: number
  upcomingCount: number
  attendanceWarnPercent: number
}

export const DEFAULT_SETTINGS: Omit<Settings, 'activeSemesterId'> = {
  gradeThresholds: { 5: 90, 4: 70, 3: 50 },
  urgentDays: 3,
  upcomingCount: 5,
  attendanceWarnPercent: 90,
}

export type NewEntity<T extends Timestamps & { id: ID }> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>

export type EntityPatch<T extends Timestamps & { id: ID }> = Partial<NewEntity<T>>
