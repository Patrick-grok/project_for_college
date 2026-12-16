import type { ControlPoint, Note, Semester, Settings, StudyEvent, Subject } from '../types'
import { DEFAULT_SETTINGS } from '../types'

function clean<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>
}

export interface SemesterRow {
  id: string
  name: string
  start_date: string
  end_date: string
  created_at: string
  updated_at: string
}
export interface SubjectRow {
  id: string
  semester_id: string
  name: string
  teachers: string[]
  control_type: Subject['controlType']
  attended: number
  total: number
  sort_order: number
  created_at: string
  updated_at: string
}
export interface ControlPointRow {
  id: string
  subject_id: string
  title: string
  date: string
  max_score: number
  score: number | null
  created_at: string
  updated_at: string
}
export interface EventRow {
  id: string
  semester_id: string
  subject_id: string | null
  type: StudyEvent['type']
  title: string
  date: string
  time: string | null
  description: string
  done: boolean
  created_at: string
  updated_at: string
}
export interface NoteRow {
  id: string
  subject_id: string | null
  title: string
  content: string
  tags: string[]
  pinned: boolean
  reminder_at: string | null
  created_at: string
  updated_at: string
}
export interface SettingsRow {
  active_semester_id: string | null
  grade_thresholds: Settings['gradeThresholds']
  urgent_days: number
  upcoming_count: number
  attendance_warn_percent: number
}

export interface Mapper<T, R> {
  toRow(entity: Partial<T>): Partial<R>
  fromRow(row: R): T
}

export const semesterMapper: Mapper<Semester, SemesterRow> = {
  toRow: (e) =>
    clean({
      id: e.id,
      name: e.name,
      start_date: e.startDate,
      end_date: e.endDate,
      created_at: e.createdAt,
      updated_at: e.updatedAt,
    }),
  fromRow: (r) => ({
    id: r.id,
    name: r.name,
    startDate: r.start_date,
    endDate: r.end_date,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }),
}

export const subjectMapper: Mapper<Subject, SubjectRow> = {
  toRow: (e) =>
    clean({
      id: e.id,
      semester_id: e.semesterId,
      name: e.name,
      teachers: e.teachers,
      control_type: e.controlType,
      attended: e.attendance?.attended,
      total: e.attendance?.total,
      sort_order: e.order,
      created_at: e.createdAt,
      updated_at: e.updatedAt,
    }),
  fromRow: (r) => ({
    id: r.id,
    semesterId: r.semester_id,
    name: r.name,
    teachers: r.teachers ?? [],
    controlType: r.control_type,
    attendance: { attended: r.attended, total: r.total },
    order: r.sort_order,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }),
}

export const controlPointMapper: Mapper<ControlPoint, ControlPointRow> = {
  toRow: (e) =>
    clean({
      id: e.id,
      subject_id: e.subjectId,
      title: e.title,
      date: e.date,
      max_score: e.maxScore,
      score: e.score,
      created_at: e.createdAt,
      updated_at: e.updatedAt,
    }),
  fromRow: (r) => ({
    id: r.id,
    subjectId: r.subject_id,
    title: r.title,
    date: r.date,
    maxScore: Number(r.max_score),
    score: r.score === null ? null : Number(r.score),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }),
}

export const eventMapper: Mapper<StudyEvent, EventRow> = {
  toRow: (e) =>
    clean({
      id: e.id,
      semester_id: e.semesterId,
      subject_id: e.subjectId,
      type: e.type,
      title: e.title,
      date: e.date,
      time: e.time,
      description: e.description,
      done: e.done,
      created_at: e.createdAt,
      updated_at: e.updatedAt,
    }),
  fromRow: (r) => ({
    id: r.id,
    semesterId: r.semester_id,
    subjectId: r.subject_id,
    type: r.type,
    title: r.title,
    date: r.date,
    time: r.time,
    description: r.description,
    done: r.done,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }),
}

export const noteMapper: Mapper<Note, NoteRow> = {
  toRow: (e) =>
    clean({
      id: e.id,
      subject_id: e.subjectId,
      title: e.title,
      content: e.content,
      tags: e.tags,
      pinned: e.pinned,
      reminder_at: e.reminderAt,
      created_at: e.createdAt,
      updated_at: e.updatedAt,
    }),
  fromRow: (r) => ({
    id: r.id,
    subjectId: r.subject_id,
    title: r.title,
    content: r.content,
    tags: r.tags ?? [],
    pinned: r.pinned,
    reminderAt: r.reminder_at ? new Date(r.reminder_at).toISOString() : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }),
}

export const settingsMapper = {
  toRow: (s: Partial<Settings>): Partial<SettingsRow> =>
    clean({
      active_semester_id: s.activeSemesterId,
      grade_thresholds: s.gradeThresholds,
      urgent_days: s.urgentDays,
      upcoming_count: s.upcomingCount,
      attendance_warn_percent: s.attendanceWarnPercent,
    }),
  fromRow: (r: SettingsRow, fallbackSemesterId: string): Settings => ({
    ...DEFAULT_SETTINGS,
    activeSemesterId: r.active_semester_id ?? fallbackSemesterId,
    gradeThresholds: r.grade_thresholds ?? DEFAULT_SETTINGS.gradeThresholds,
    urgentDays: r.urgent_days,
    upcomingCount: r.upcoming_count,
    attendanceWarnPercent: r.attendance_warn_percent,
  }),
}
