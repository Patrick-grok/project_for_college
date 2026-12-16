import { useQuery } from '@tanstack/react-query'
import { data, type ID, type NewEntity, type StudyEvent } from '@/data'
import type { DateRange } from '@/core/module'
import { getAgendaProviders } from '@/core/registry'
import { useDataMutation } from '@/hooks/useDataMutation'
import { useProviderContext } from '@/hooks/useProviderContext'
import { sortAgenda } from './lib/agenda'

export function useEvents(semesterId?: ID) {
  return useQuery({
    queryKey: ['events', semesterId],
    queryFn: () => data.events.listBySemester(semesterId!),
    enabled: !!semesterId,
  })
}

export function useAgenda(range: DateRange | null) {
  const ctx = useProviderContext()
  return useQuery({
    queryKey: ['agenda', ctx?.semester.id, range?.from, range?.to],
    queryFn: async () => {
      const lists = await Promise.all(getAgendaProviders().map((p) => p.getItems(ctx!, range!)))
      return sortAgenda(lists.flat())
    },
    enabled: !!ctx && !!range,
  })
}

export function useSaveEvent() {
  return useDataMutation(
    (args: { id?: ID; input: NewEntity<StudyEvent> }) =>
      args.id ? data.events.update(args.id, args.input) : data.events.create(args.input),
    { successMessage: 'Событие сохранено' },
  )
}

export function useToggleEventDone() {
  return useDataMutation((args: { id: ID; done: boolean }) => data.events.update(args.id, { done: args.done }), {
    successMessage: (e) => (e.done ? 'Отмечено выполненным' : 'Снова в работе'),
  })
}

export function useDeleteEvent() {
  return useDataMutation((id: ID) => data.events.delete(id), { successMessage: 'Событие удалено' })
}
