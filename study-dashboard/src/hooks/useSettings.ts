import { useQuery } from '@tanstack/react-query'
import { data, type NewEntity, type Semester, type Settings, type ID } from '@/data'
import { useDataMutation } from './useDataMutation'

export const settingsKeys = {
  settings: ['settings'] as const,
  semesters: ['semesters'] as const,
}

export function useSettings() {
  return useQuery({ queryKey: settingsKeys.settings, queryFn: () => data.settings.get() })
}

export function useUpdateSettings(successMessage?: string) {
  return useDataMutation((patch: Partial<Settings>) => data.settings.update(patch), {
    successMessage,
  })
}

export function useSemesters() {
  return useQuery({ queryKey: settingsKeys.semesters, queryFn: () => data.semesters.getAll() })
}

export function useActiveSemester() {
  const settings = useSettings()
  const semesters = useSemesters()
  const semester = semesters.data?.find((s) => s.id === settings.data?.activeSemesterId)
  return { semester, isLoading: settings.isLoading || semesters.isLoading }
}

export function useCreateSemester() {
  return useDataMutation(
    async (args: { input: NewEntity<Semester>; copySubjectsFrom?: ID; makeActive: boolean }) => {
      const semester = await data.semesters.createWithSubjects(args.input, args.copySubjectsFrom)
      if (args.makeActive) await data.settings.update({ activeSemesterId: semester.id })
      return semester
    },
    { successMessage: (s) => `Семестр «${s.name}» создан` },
  )
}

export function useUpdateSemester() {
  return useDataMutation(
    (args: { id: ID; patch: Partial<NewEntity<Semester>> }) => data.semesters.update(args.id, args.patch),
    { successMessage: 'Семестр сохранён' },
  )
}

export function useDeleteSemester() {
  return useDataMutation((id: ID) => data.semesters.delete(id), { successMessage: 'Семестр удалён' })
}
