import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { data, type ControlPoint, type EntityPatch, type ID, type NewEntity, type Subject } from '@/data'
import { todayISO } from '@/core/dates'
import { useDataMutation } from '@/hooks/useDataMutation'
import { useSettings } from '@/hooks/useSettings'
import { buildPerformance } from './lib/performance'

export const subjectKeys = {
  bySemester: (semesterId?: ID) => ['subjects', semesterId] as const,
  one: (id?: ID) => ['subject', id] as const,
  cpsBySemester: (semesterId?: ID) => ['controlPoints', 'semester', semesterId] as const,
}

export function useSubjects(semesterId?: ID) {
  return useQuery({
    queryKey: subjectKeys.bySemester(semesterId),
    queryFn: () => data.subjects.listBySemester(semesterId!),
    enabled: !!semesterId,
  })
}

export function useSubject(id?: ID) {
  return useQuery({
    queryKey: subjectKeys.one(id),
    queryFn: async () => (await data.subjects.get(id!)) ?? null,
    enabled: !!id,
  })
}

export function useSemesterControlPoints(semesterId?: ID) {
  return useQuery({
    queryKey: subjectKeys.cpsBySemester(semesterId),
    queryFn: () => data.controlPoints.listBySemester(semesterId!),
    enabled: !!semesterId,
  })
}

export function usePerformance() {
  const { data: settings } = useSettings()
  const semesterId = settings?.activeSemesterId
  const subjects = useSubjects(semesterId)
  const cps = useSemesterControlPoints(semesterId)
  const today = todayISO()

  const performance = useMemo(() => {
    if (!settings || !subjects.data || !cps.data) return null
    return buildPerformance(subjects.data, cps.data, settings, today)
  }, [settings, subjects.data, cps.data, today])

  return { performance, settings, isLoading: !performance }
}

export function useCreateSubject() {
  return useDataMutation(
    async (input: Omit<NewEntity<Subject>, 'order'>) => {
      const existing = await data.subjects.listBySemester(input.semesterId)
      const order = existing.reduce((max, s) => Math.max(max, s.order), -1) + 1
      return data.subjects.create({ ...input, order })
    },
    { successMessage: (s) => `Предмет «${s.name}» добавлен` },
  )
}

export function useUpdateSubject(successMessage = 'Сохранено') {
  return useDataMutation(
    (args: { id: ID; patch: EntityPatch<Subject> }) => data.subjects.update(args.id, args.patch),
    { successMessage },
  )
}

export function useDeleteSubject() {
  return useDataMutation((id: ID) => data.subjects.delete(id), { successMessage: 'Предмет удалён' })
}

export function useSaveControlPoint() {
  return useDataMutation(
    (args: { id?: ID; input: NewEntity<ControlPoint> }) =>
      args.id ? data.controlPoints.update(args.id, args.input) : data.controlPoints.create(args.input),
    { successMessage: 'КТ сохранена' },
  )
}

export function useSetScore() {
  return useDataMutation((args: { id: ID; score: number | null }) =>
    data.controlPoints.update(args.id, { score: args.score }),
  )
}

export function useDeleteControlPoint() {
  return useDataMutation((id: ID) => data.controlPoints.delete(id), { successMessage: 'КТ удалена' })
}
