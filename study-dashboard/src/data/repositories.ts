import type {
  ControlPoint,
  EntityPatch,
  ID,
  NewEntity,
  Note,
  Semester,
  Settings,
  StudyEvent,
  Subject,
} from './types'
import type { BackupData } from './backup'

export interface CrudRepository<T extends { id: ID; createdAt: string; updatedAt: string }> {
  getAll(): Promise<T[]>
  get(id: ID): Promise<T | undefined>
  create(input: NewEntity<T>): Promise<T>
  update(id: ID, patch: EntityPatch<T>): Promise<T>
  delete(id: ID): Promise<void>
}

export interface SemesterRepository extends CrudRepository<Semester> {
  createWithSubjects(input: NewEntity<Semester>, copySubjectsFrom?: ID): Promise<Semester>
}

export interface SubjectRepository extends CrudRepository<Subject> {
  listBySemester(semesterId: ID): Promise<Subject[]>
}

export interface ControlPointRepository extends CrudRepository<ControlPoint> {
  listBySubject(subjectId: ID): Promise<ControlPoint[]>
  listBySemester(semesterId: ID): Promise<ControlPoint[]>
}

export interface StudyEventRepository extends CrudRepository<StudyEvent> {
  listBySemester(semesterId: ID): Promise<StudyEvent[]>
}

export type NoteRepository = CrudRepository<Note>

export interface SettingsRepository {
  get(): Promise<Settings>
  update(patch: Partial<Settings>): Promise<Settings>
}

export interface DataSource {
  init(): Promise<void>
  isEmpty(): Promise<boolean>

  semesters: SemesterRepository
  subjects: SubjectRepository
  controlPoints: ControlPointRepository
  events: StudyEventRepository
  notes: NoteRepository
  settings: SettingsRepository

  exportAll(): Promise<BackupData>
  replaceAll(data: BackupData): Promise<void>
}
