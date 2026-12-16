import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Plus, Search, StickyNote, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { Reveal } from '@/components/common/Reveal'
import { useQuery } from '@tanstack/react-query'
import { data, type Note } from '@/data'
import { cn } from '@/lib/utils'
import { useNotes } from '../hooks'
import { collectTags, filterNotes, type NoteFilter } from '../lib/notes'
import { NoteCard } from '../components/NoteCard'
import { NoteEditorDialog } from '../components/NoteEditorDialog'

function useAllSubjectNames() {
  const { data: subjects = [] } = useQuery({ queryKey: ['subjects', 'all'], queryFn: () => data.subjects.getAll() })
  return useMemo(() => new Map(subjects.map((s) => [s.id, s.name])), [subjects])
}

function NotesGrid({
  notes,
  names,
  onOpen,
  onTag,
}: {
  notes: Note[]
  names: Map<string, string>
  onOpen: (n: Note) => void
  onTag: (t: string) => void
}) {
  return (
    <div className="columns-1 gap-section sm:columns-2 xl:columns-3">
      {notes.map((n, i) => (
        <Reveal key={n.id} index={i} className="mb-section break-inside-avoid">
          <NoteCard
            note={n}
            subjectName={n.subjectId ? names.get(n.subjectId) : undefined}
            onOpen={() => onOpen(n)}
            onTagClick={onTag}
          />
        </Reveal>
      ))}
    </div>
  )
}

export function NotesPage() {
  const { data: notes } = useNotes()
  const names = useAllSubjectNames()
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState<NoteFilter>({ query: '', tag: null, subjectId: 'all' })
  const [creating, setCreating] = useState(false)

  const openId = params.get('open')
  const openNote = notes?.find((n) => n.id === openId)
  const setOpen = (id: string | null) =>
    setParams((p) => {
      if (id) p.set('open', id)
      else p.delete('open')
      return p
    })

  const tags = useMemo(() => collectTags(notes ?? []), [notes])
  const filtered = useMemo(() => filterNotes(notes ?? [], filter, names), [notes, filter, names])
  const pinned = filtered.filter((n) => n.pinned)
  const others = filtered.filter((n) => !n.pinned)
  const isFiltering = filter.query !== '' || filter.tag !== null || filter.subjectId !== 'all'

  const subjectOptions = [...names.entries()]

  return (
    <>
      <PageHeader
        title="Заметки"
        description={notes ? `${notes.length} всего` : undefined}
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus /> Заметка
          </Button>
        }
      />

      <div className="mb-section flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Поиск"
              value={filter.query}
              onChange={(e) => setFilter({ ...filter, query: e.target.value })}
              className="bg-card pl-9 shadow-soft"
              aria-label="Поиск"
            />
          </div>
          <Select value={filter.subjectId} onValueChange={(v) => setFilter({ ...filter, subjectId: v })}>
            <SelectTrigger className="w-full bg-card shadow-soft sm:w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все предметы</SelectItem>
              <SelectItem value="none">Без предмета</SelectItem>
              {subjectOptions
                .filter(([id]) => notes?.some((n) => n.subjectId === id))
                .map(([id, name]) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>

        {tags.length > 0 && (
          <div className="-mx-page flex gap-2 overflow-x-auto px-page pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {tags.map((t) => {
              const active = filter.tag === t
              return (
                <button
                  key={t}
                  onClick={() => setFilter({ ...filter, tag: active ? null : t })}
                  aria-pressed={active}
                  className={cn(
                    'shrink-0 cursor-pointer rounded-full px-3 py-1 text-sm transition-colors',
                    active ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground shadow-soft hover:text-foreground',
                  )}
                >
                  #{t}
                </button>
              )
            })}
          </div>
        )}

        {isFiltering && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            Найдено: {filtered.length}
            <Button variant="ghost" size="xs" onClick={() => setFilter({ query: '', tag: null, subjectId: 'all' })}>
              <X /> Сбросить
            </Button>
          </div>
        )}
      </div>

      {!notes ? (
        <div className="grid grid-cols-1 gap-section sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon={StickyNote}
          title="Заметок пока нет"
          description="Записывай формулы, задания, идеи для курсового. Можно привязать к предмету и поставить напоминание."
          action={
            <Button onClick={() => setCreating(true)}>
              <Plus /> Первая заметка
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="Ничего не найдено" description="Попробуй другой запрос или сбрось фильтры" />
      ) : (
        <div className="flex flex-col gap-2">
          {pinned.length > 0 && (
            <>
              <h2 className="text-sm font-medium text-muted-foreground">Закреплённые</h2>
              <NotesGrid notes={pinned} names={names} onOpen={(n) => setOpen(n.id)} onTag={(t) => setFilter({ ...filter, tag: t })} />
            </>
          )}
          {others.length > 0 && (
            <>
              {pinned.length > 0 && <h2 className="text-sm font-medium text-muted-foreground">Остальные</h2>}
              <NotesGrid notes={others} names={names} onOpen={(n) => setOpen(n.id)} onTag={(t) => setFilter({ ...filter, tag: t })} />
            </>
          )}
        </div>
      )}

      <NoteEditorDialog
        open={creating || !!openNote}
        onOpenChange={(o) => {
          if (o) return
          setCreating(false)
          setOpen(null)
        }}
        note={creating ? undefined : openNote}
        knownTags={tags}
      />
    </>
  )
}
