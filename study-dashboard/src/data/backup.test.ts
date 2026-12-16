import { describe, expect, it } from 'vitest'
import { createBackupFile, parseBackup, type BackupData } from './backup'
import { DEFAULT_SETTINGS } from './types'

const sample: BackupData = {
  semesters: [{ id: 'sem1', name: 'Осень', startDate: '2026-09-01', endDate: '2027-01-31', createdAt: '', updatedAt: '' }],
  subjects: [],
  controlPoints: [],
  events: [],
  notes: [],
  settings: { ...DEFAULT_SETTINGS, activeSemesterId: 'sem1' },
}

describe('резервная копия', () => {
  it('экспорт → импорт возвращает те же данные', () => {
    const json = JSON.stringify(createBackupFile(sample))
    expect(parseBackup(json).data).toEqual(sample)
  })

  it('понятная ошибка на «чужой» файл', () => {
    expect(() => parseBackup('{"hello": 1}')).toThrow(/резервную копию/)
    expect(() => parseBackup('не json')).toThrow(/JSON/)
  })

  it('отклоняет копию без активного семестра', () => {
    const bad = { ...sample, settings: { ...sample.settings, activeSemesterId: 'nope' } }
    expect(() => parseBackup(JSON.stringify(createBackupFile(bad)))).toThrow(/активный семестр/)
  })
})
