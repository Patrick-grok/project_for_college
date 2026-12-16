import type { Table } from 'dexie'
import type {
  CrudRepository,
  DataSource,
  SettingsRepository,
} from '../repositories'
import type { EntityPatch, ID, NewEntity, Settings, Subject } from '../types'
import { DEFAULT_SETTINGS } from '../types'
import { SEED_SEMESTER, SEED_SUBJECTS } from '../seed'
import { AppDatabase, type SettingsRecord } from './db'

type Entity = { id: ID; createdAt: string; updatedAt: string }

const now = () => new Date().toISOString()
const newId = () => crypto.randomUUID()

function createCrud<T extends Entity>(
  db: AppDatabase,
  table: Table<T, ID, any>,
  onDelete?: (id: ID) => Promise<void>,
): CrudRepository<T> {
  return {
    getAll: () => table.toArray(),
    get: (id) => table.get(id),

    async create(input: NewEntity<T>) {
      const ts = now()
      const entity = { ...input, id: newId(), createdAt: ts, updatedAt: ts } as T
      await table.add(entity)
      return entity
    },

    async update(id: ID, patch: EntityPatch<T>) {
      const existing = await table.get(id)
      if (!existing) throw new Error('Запись не найдена')
      const updated = { ...existing, ...patch, id, updatedAt: now() } as T
      await table.put(updated)
      return updated
    },

    async delete(id: ID) {
      await db.transaction('rw', db.tables, async () => {
        await onDelete?.(id)
        await table.delete(id)
      })
    },
  }
}

export function createDexieDataSource(db = new AppDatabase()): DataSource {
  const onSubjectDelete = async (subjectId: ID) => {
    await db.controlPoints.where('subjectId').equals(subjectId).delete()
    await db.events.where('subjectId').equals(subjectId).modify({ subjectId: null })
    await db.notes.where('subjectId').equals(subjectId).modify({ subjectId: null })
  }
  const onSemesterDelete = async (semesterId: ID) => {
    const subjectIds = await db.subjects.where('semesterId').equals(semesterId).primaryKeys()
    for (const id of subjectIds) await onSubjectDelete(id)
    await db.subjects.where('semesterId').equals(semesterId).delete()
    await db.events.where('semesterId').equals(semesterId).delete()
  }

  const semesterCrud = createCrud(db, db.semesters, onSemesterDelete)
  const subjectCrud = createCrud(db, db.subjects, onSubjectDelete)
  const controlPointCrud = createCrud(db, db.controlPoints)
  const eventCrud = createCrud(db, db.events)
  const noteCrud = createCrud(db, db.notes)

  const sortByOrder = (list: Subject[]) => list.sort((a, b) => a.order - b.order)

  const settings: SettingsRepository = {
    async get() {
      const record = await db.settings.get('app')
      if (!record) throw new Error('Настройки не инициализированы')
      const { key: _key, ...rest } = record
      return { ...DEFAULT_SETTINGS, ...rest }
    },
    async update(patch: Partial<Settings>) {
      const current = await settings.get()
      const next: SettingsRecord = { ...current, ...patch, key: 'app' }
      await db.settings.put(next)
      const { key: _key, ...rest } = next
      return rest
    },
  }

  async function seedIfEmpty() {
    await db.transaction('rw', db.semesters, db.subjects, db.settings, async () => {
      if ((await db.semesters.count()) > 0) return
      const ts = now()
      const semesterId = newId()
      await db.semesters.add({ ...SEED_SEMESTER, id: semesterId, createdAt: ts, updatedAt: ts })
      await db.subjects.bulkAdd(
        SEED_SUBJECTS.map((s, index) => ({
          ...s,
          id: newId(),
          semesterId,
          controlType: null,
          attendance: { attended: 0, total: 0 },
          order: index,
          createdAt: ts,
          updatedAt: ts,
        })),
      )
      await db.settings.put({ ...DEFAULT_SETTINGS, activeSemesterId: semesterId, key: 'app' })
    })
  }

  return {
    async init() {
      await db.open()
      await seedIfEmpty()
    },

    isEmpty: async () => (await db.semesters.count()) === 0,

    semesters: {
      ...semesterCrud,
      getAll: async () => (await db.semesters.orderBy('startDate').toArray()).reverse(),
      async createWithSubjects(input, copySubjectsFrom) {
        return db.transaction('rw', db.semesters, db.subjects, async () => {
          const semester = await semesterCrud.create(input)
          if (copySubjectsFrom) {
            const source = await db.subjects.where('semesterId').equals(copySubjectsFrom).toArray()
            const ts = now()
            await db.subjects.bulkAdd(
              source.map((s) => ({
                ...s,
                id: newId(),
                semesterId: semester.id,
                attendance: { attended: 0, total: 0 },
                createdAt: ts,
                updatedAt: ts,
              })),
            )
          }
          return semester
        })
      },
    },

    subjects: {
      ...subjectCrud,
      listBySemester: async (semesterId) =>
        sortByOrder(await db.subjects.where('semesterId').equals(semesterId).toArray()),
    },

    controlPoints: {
      ...controlPointCrud,
      listBySubject: (subjectId) => db.controlPoints.where('subjectId').equals(subjectId).sortBy('date'),
      async listBySemester(semesterId) {
        const subjectIds = await db.subjects.where('semesterId').equals(semesterId).primaryKeys()
        return db.controlPoints.where('subjectId').anyOf(subjectIds).sortBy('date')
      },
    },

    events: {
      ...eventCrud,
      listBySemester: (semesterId) => db.events.where('semesterId').equals(semesterId).sortBy('date'),
    },

    notes: noteCrud,
    settings,

    async exportAll() {
      return {
        semesters: await db.semesters.toArray(),
        subjects: await db.subjects.toArray(),
        controlPoints: await db.controlPoints.toArray(),
        events: await db.events.toArray(),
        notes: await db.notes.toArray(),
        settings: await settings.get(),
      }
    },

    async replaceAll(data) {
      await db.transaction('rw', db.tables, async () => {
        await Promise.all(db.tables.map((t) => t.clear()))
        await db.semesters.bulkAdd(data.semesters)
        await db.subjects.bulkAdd(data.subjects)
        await db.controlPoints.bulkAdd(data.controlPoints)
        await db.events.bulkAdd(data.events)
        await db.notes.bulkAdd(data.notes)
        await db.settings.put({ ...DEFAULT_SETTINGS, ...data.settings, key: 'app' })
      })
    },
  }
}
