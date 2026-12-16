import Dexie, { type EntityTable } from 'dexie'
import type { ControlPoint, Note, Semester, Settings, StudyEvent, Subject } from '../types'

export type SettingsRecord = Settings & { key: 'app' }

export class AppDatabase extends Dexie {
  semesters!: EntityTable<Semester, 'id'>
  subjects!: EntityTable<Subject, 'id'>
  controlPoints!: EntityTable<ControlPoint, 'id'>
  events!: EntityTable<StudyEvent, 'id'>
  notes!: EntityTable<Note, 'id'>
  settings!: EntityTable<SettingsRecord, 'key'>

  constructor(name = 'study-dashboard') {
    super(name)

    this.version(1).stores({
      semesters: 'id, startDate',
      subjects: 'id, semesterId, order',
      controlPoints: 'id, subjectId, date',
      events: 'id, semesterId, subjectId, date',
      notes: 'id, subjectId, updatedAt, reminderAt, *tags',
      settings: 'key',
    })
  }
}
