import { useQuery } from '@tanstack/react-query'
import { data, type ID, type NewEntity, type Note } from '@/data'
import { useDataMutation } from '@/hooks/useDataMutation'
import { sortNotes } from './lib/notes'

export function useNotes() {
  return useQuery({ queryKey: ['notes'], queryFn: async () => sortNotes(await data.notes.getAll()) })
}

export function useSaveNote() {
  return useDataMutation(
    (args: { id?: ID; input: NewEntity<Note> }) =>
      args.id ? data.notes.update(args.id, args.input) : data.notes.create(args.input),
    { successMessage: 'Заметка сохранена' },
  )
}

export function useTogglePin() {
  return useDataMutation((note: Note) => data.notes.update(note.id, { pinned: !note.pinned }), {
    successMessage: (n) => (n.pinned ? 'Закреплено' : 'Откреплено'),
  })
}

export function useDeleteNote() {
  return useDataMutation((id: ID) => data.notes.delete(id), { successMessage: 'Заметка удалена' })
}
