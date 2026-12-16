import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js'
import type { CrudRepository, DataSource, SettingsRepository } from '../repositories'
import type { EntityPatch, ID, NewEntity, Semester, Settings } from '../types'
import {
  controlPointMapper,
  eventMapper,
  noteMapper,
  semesterMapper,
  settingsMapper,
  subjectMapper,
  type Mapper,
  type SettingsRow,
} from './mappers'

export class NetworkError extends Error {
  constructor() {
    super('Нет подключения к интернету')
    this.name = 'NetworkError'
  }
}

function check(error: PostgrestError | null): void {
  if (!error) return
  const msg = error.message ?? ''
  if (!navigator.onLine || /failed to fetch|networkerror|load failed|network request failed/i.test(msg)) {
    throw new NetworkError()
  }
  if (error.code === '42501') throw new Error('Нет доступа — попробуй войти заново')
  throw new Error(`Ошибка сервера: ${msg}`)
}

const now = () => new Date().toISOString()
const newId = () => crypto.randomUUID()

type Entity = { id: ID; createdAt: string; updatedAt: string }

function createCrud<T extends Entity, R>(
  db: SupabaseClient,
  table: string,
  mapper: Mapper<T, R>,
  orderBy: string = 'created_at',
): CrudRepository<T> {
  const map = (rows: R[] | null) => (rows ?? []).map(mapper.fromRow)
  return {
    async getAll() {
      const { data, error } = await db.from(table).select('*').order(orderBy)
      check(error)
      return map(data as R[])
    },
    async get(id) {
      const { data, error } = await db.from(table).select('*').eq('id', id).maybeSingle()
      check(error)
      return data ? mapper.fromRow(data as R) : undefined
    },
    async create(input: NewEntity<T>) {
      const ts = now()
      const entity = { ...input, id: newId(), createdAt: ts, updatedAt: ts } as T
      const { data, error } = await db.from(table).insert(mapper.toRow(entity) as object).select().single()
      check(error)
      return mapper.fromRow(data as R)
    },
    async update(id, patch: EntityPatch<T>) {
      const row = mapper.toRow({ ...patch, updatedAt: now() } as Partial<T>)
      const { data, error } = await db.from(table).update(row as object).eq('id', id).select().single()
      check(error)
      return mapper.fromRow(data as R)
    },
    async delete(id) {
      const { error } = await db.from(table).delete().eq('id', id)
      check(error)
    },
  }
}

export function createSupabaseDataSource(db: SupabaseClient): DataSource {
  const semesterCrud = createCrud(db, 'semesters', semesterMapper, 'start_date')
  const subjectCrud = createCrud(db, 'subjects', subjectMapper, 'sort_order')
  const cpCrud = createCrud(db, 'control_points', controlPointMapper, 'date')
  const eventCrud = createCrud(db, 'events', eventMapper, 'date')
  const noteCrud = createCrud(db, 'notes', noteMapper, 'updated_at')

  async function firstSemesterId(): Promise<string> {
    const list = await semesterCrud.getAll()
    return list.at(-1)?.id ?? ''
  }

  const settings: SettingsRepository = {
    async get() {
      const { data, error } = await db.from('settings').select('*').maybeSingle()
      check(error)
      const fallback = await firstSemesterId()
      if (!data) return settingsMapper.fromRow({} as SettingsRow, fallback)
      return settingsMapper.fromRow(data as SettingsRow, fallback)
    },
    async update(patch: Partial<Settings>) {
      const { error } = await db
        .from('settings')
        .upsert({ ...settingsMapper.toRow(patch), updated_at: now() }, { onConflict: 'user_id' })
      check(error)
      return settings.get()
    },
  }

  const subjectsBySemester = async (semesterId: ID) => {
    const { data, error } = await db.from('subjects').select('*').eq('semester_id', semesterId).order('sort_order')
    check(error)
    return (data ?? []).map(subjectMapper.fromRow)
  }

  return {
    async init() {},

    async isEmpty() {
      const { count, error } = await db.from('semesters').select('id', { count: 'exact', head: true })
      check(error)
      return (count ?? 0) === 0
    },

    semesters: {
      ...semesterCrud,
      getAll: async () => (await semesterCrud.getAll()).reverse(),
      async createWithSubjects(input: NewEntity<Semester>, copySubjectsFrom?: ID) {
        const semester = await semesterCrud.create(input)
        if (copySubjectsFrom) {
          const source = await subjectsBySemester(copySubjectsFrom)
          const ts = now()
          const rows = source.map((s) =>
            subjectMapper.toRow({
              ...s,
              id: newId(),
              semesterId: semester.id,
              attendance: { attended: 0, total: 0 },
              createdAt: ts,
              updatedAt: ts,
            }),
          )
          if (rows.length) check((await db.from('subjects').insert(rows)).error)
        }
        return semester
      },
    },

    subjects: { ...subjectCrud, listBySemester: subjectsBySemester },

    controlPoints: {
      ...cpCrud,
      async listBySubject(subjectId) {
        const { data, error } = await db.from('control_points').select('*').eq('subject_id', subjectId).order('date')
        check(error)
        return (data ?? []).map(controlPointMapper.fromRow)
      },
      async listBySemester(semesterId) {
        const ids = (await subjectsBySemester(semesterId)).map((s) => s.id)
        if (ids.length === 0) return []
        const { data, error } = await db.from('control_points').select('*').in('subject_id', ids).order('date')
        check(error)
        return (data ?? []).map(controlPointMapper.fromRow)
      },
    },

    events: {
      ...eventCrud,
      async listBySemester(semesterId) {
        const { data, error } = await db.from('events').select('*').eq('semester_id', semesterId).order('date')
        check(error)
        return (data ?? []).map(eventMapper.fromRow)
      },
    },

    notes: noteCrud,
    settings,

    async exportAll() {
      const [semesters, subjects, controlPoints, events, notes] = await Promise.all([
        semesterCrud.getAll(),
        subjectCrud.getAll(),
        cpCrud.getAll(),
        eventCrud.getAll(),
        noteCrud.getAll(),
      ])
      return { semesters, subjects, controlPoints, events, notes, settings: await settings.get() }
    },

    async replaceAll(backup) {
      check((await db.from('notes').delete().not('id', 'is', null)).error)
      check((await db.from('settings').delete().not('user_id', 'is', null)).error)
      check((await db.from('semesters').delete().not('id', 'is', null)).error)

      const insert = async (table: string, rows: object[]) => {
        if (rows.length) check((await db.from(table).insert(rows)).error)
      }
      await insert('semesters', backup.semesters.map((e) => semesterMapper.toRow(e)))
      await insert('subjects', backup.subjects.map((e) => subjectMapper.toRow(e)))
      await insert('control_points', backup.controlPoints.map((e) => controlPointMapper.toRow(e)))
      await insert('events', backup.events.map((e) => eventMapper.toRow(e)))
      await insert('notes', backup.notes.map((e) => noteMapper.toRow(e)))
      await settings.update(backup.settings)
    },
  }
}
