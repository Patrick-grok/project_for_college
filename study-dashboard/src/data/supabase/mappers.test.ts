import { describe, expect, it } from 'vitest'
import type { ControlPoint, Note, Subject } from '../types'
import { controlPointMapper, noteMapper, subjectMapper, type ControlPointRow, type NoteRow, type SubjectRow } from './mappers'

const ts = '2026-11-14T10:00:00.000Z'

describe('mappers: наши типы ↔ строки базы', () => {
  it('предмет: туда и обратно без потерь', () => {
    const subject: Subject = {
      id: 's1',
      semesterId: 'sem',
      name: 'DevOps',
      teachers: ['Агарзаев К. И.'],
      controlType: 'exam',
      attendance: { attended: 7, total: 9 },
      order: 2,
      createdAt: ts,
      updatedAt: ts,
    }
    const row = subjectMapper.toRow(subject)
    expect(row).toMatchObject({ semester_id: 'sem', attended: 7, total: 9, sort_order: 2 })
    expect(subjectMapper.fromRow(row as SubjectRow)).toEqual(subject)
  })

  it('частичное изменение не содержит лишних полей', () => {
    expect(subjectMapper.toRow({ name: 'Новое' })).toEqual({ name: 'Новое' })
  })

  it('КТ: numeric из базы строкой превращается в число, null сохраняется', () => {
    const row = { id: 'c', subject_id: 's', title: 'КТ', date: '2026-11-01', max_score: '20', score: null, created_at: ts, updated_at: ts }
    const cp: ControlPoint = controlPointMapper.fromRow(row as unknown as ControlPointRow)
    expect(cp.maxScore).toBe(20)
    expect(cp.score).toBeNull()
  })

  it('заметка: время напоминания приводится к ISO', () => {
    const row: NoteRow = {
      id: 'n',
      subject_id: null,
      title: 't',
      content: '',
      tags: ['а'],
      pinned: true,
      reminder_at: '2026-11-20T15:30:00+00:00',
      created_at: ts,
      updated_at: ts,
    }
    const note: Note = noteMapper.fromRow(row)
    expect(note.reminderAt).toBe('2026-11-20T15:30:00.000Z')
  })
})
