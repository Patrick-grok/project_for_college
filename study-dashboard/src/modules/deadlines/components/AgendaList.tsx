import type { AgendaItem } from '@/core/module'
import { todayISO } from '@/core/dates'
import { useActiveSemester, useSettings } from '@/hooks/useSettings'
import { useEvents } from '../hooks'
import { AgendaItemRow } from './AgendaItemRow'
import { EventActions } from './EventActions'

export function AgendaList({ items, showDate = true }: { items: AgendaItem[]; showDate?: boolean }) {
  const { data: settings } = useSettings()
  const { semester } = useActiveSemester()
  const { data: events = [] } = useEvents(semester?.id)
  const eventsById = new Map(events.map((e) => [e.id, e]))
  const today = todayISO()

  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const event = item.source === 'deadlines' ? eventsById.get(item.refId) : undefined
        return (
          <li key={item.id}>
            <AgendaItemRow
              item={item}
              today={today}
              urgentDays={settings?.urgentDays ?? 3}
              showDate={showDate}
              actions={event && <EventActions event={event} />}
            />
          </li>
        )
      })}
    </ul>
  )
}
