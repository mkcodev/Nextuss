import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ListTodo, Plus } from 'lucide-react'
import { Button, Card, EmptyState, Skeleton } from '../../design/primitives'
import { todayKey } from '../../lib/dates'
import { listAllTasks } from '../../db/repositories/tasks'
import { listProjects } from '../../db/repositories/projects'
import { listTags } from '../../db/repositories/tags'
import { createTaskView, ensureDefaultTaskViews, listTaskViews, updateTaskView } from '../../db/repositories/taskViews'
import { applyTaskView, mergeViewDraft, type TaskViewDraft } from './taskViewFilter'
import { useTaskFormStore } from './taskFormStore'
import { TaskBulkBar } from './TaskBulkBar'
import { TaskFilters } from './TaskFilters'
import { TaskTable } from './TaskTable'
import { TaskViewTabs } from './TaskViewTabs'
import { ROWS_PAGE_SIZE, toggleInArray } from './taskViewLabels'
import { useListNav } from '../../app/shortcuts/listNavStore'
import type { Task, TaskColumnKey, TaskSortField, TaskView } from '../../db/types'

export function TasksPage() {
  const today = todayKey()
  const views = useLiveQuery(() => listTaskViews(), []) ?? []
  const allTasksQuery = useLiveQuery(() => listAllTasks(), [])
  const allTasks = allTasksQuery ?? []
  const projects = useLiveQuery(() => listProjects(true), []) ?? []
  const tags = useLiveQuery(() => listTags(), []) ?? []
  const openEditTask = useTaskFormStore((s) => s.openEdit)
  const openCreateTask = useTaskFormStore((s) => s.openCreate)

  const [activeViewId, setActiveViewId] = useState<number | null>(null)
  // Plegados por defecto: son ~20 controles; se abren cuando hacen falta (AUDITORIA P2 #5).
  const [showFilters, setShowFilters] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [lastCheckedIndex, setLastCheckedIndex] = useState<number | null>(null)
  const [visibleRows, setVisibleRows] = useState(ROWS_PAGE_SIZE)
  const [cursor, setCursor] = useState(0)
  const [draft, setDraft] = useState<{ viewId: number; changes: TaskViewDraft } | null>(null)

  useEffect(() => {
    void ensureDefaultTaskViews(today)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Cambiar de vista activa vacía la selección — aplicar una acción en lote a filas que ya no se
  // están viendo sería sorprendente, no un atajo útil.
  useEffect(() => {
    setSelectedIds(new Set())
    setLastCheckedIndex(null)
    setVisibleRows(ROWS_PAGE_SIZE)
  }, [activeViewId])

  // Sin efecto de "selecciona la primera vista por defecto": si no se ha elegido ninguna todavía,
  // se deriva directamente de `views[0]` en cada render — evita depender de la referencia (nueva en
  // cada emisión de `useLiveQuery`) dentro de un efecto.
  const effectiveViewId = activeViewId ?? views[0]?.id ?? null
  const savedView = views.find((v) => v.id === effectiveViewId)
  const activeDraft = draft && draft.viewId === effectiveViewId ? draft.changes : null
  const activeView = savedView ? mergeViewDraft(savedView, activeDraft) : undefined
  const projectsById = new Map(projects.map((p) => [p.id!, p]))
  const tagsById = new Map(tags.map((t) => [t.id!, t]))
  const rows = activeView ? applyTaskView(allTasks, activeView, today) : []
  const shownRows = rows.slice(0, visibleRows)
  const rowsAllSelected = rows.length > 0 && rows.every((t) => t.id != null && selectedIds.has(t.id))
  const rowsSomeSelected = rows.some((t) => t.id != null && selectedIds.has(t.id))

  // Filtros/columnas/orden van a un borrador local, no a la vista guardada: explorar no debe
  // reescribir las vistas de fábrica. Solo "Guardar" (o "Guardar como nueva") las persiste.
  const patchDraft = (changes: TaskViewDraft) => {
    if (effectiveViewId == null) return
    setDraft((prev) => ({
      viewId: effectiveViewId,
      changes: { ...(prev?.viewId === effectiveViewId ? prev.changes : {}), ...changes },
    }))
  }

  const patchFilters = (changes: Partial<TaskView['filters']>) => {
    if (!activeView) return
    patchDraft({ filters: { ...activeView.filters, ...changes } })
  }

  const toggleColumn = (col: TaskColumnKey) => {
    if (!activeView) return
    patchDraft({ columns: toggleInArray(activeView.columns, col) })
  }

  const toggleSort = (field: TaskSortField) => {
    if (!activeView) return
    if (activeView.sortField === field) {
      patchDraft({ sortDir: activeView.sortDir === 'asc' ? 'desc' : 'asc' })
    } else {
      patchDraft({ sortField: field, sortDir: 'asc' })
    }
  }

  const handleSaveDraft = async () => {
    if (!savedView || !activeDraft) return
    await updateTaskView(savedView.id!, activeDraft)
    setDraft(null)
  }

  const handleResetDraft = () => setDraft(null)

  const handleNewView = async () => {
    const base = activeView
    const id = await createTaskView({
      name: 'Nueva vista',
      filters: base?.filters ?? {},
      sortField: base?.sortField ?? 'createdAt',
      sortDir: base?.sortDir ?? 'desc',
      columns: base?.columns ?? ['priority', 'project', 'scheduledDate'],
    })
    setDraft(null)
    setActiveViewId(id)
  }

  const toggleRowChecked = (index: number, task: Task, shiftKey: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (shiftKey && lastCheckedIndex != null) {
        const [from, to] = lastCheckedIndex < index ? [lastCheckedIndex, index] : [index, lastCheckedIndex]
        for (let i = from; i <= to; i++) {
          const id = rows[i]?.id
          if (id != null) next.add(id)
        }
      } else if (task.id != null) {
        if (next.has(task.id)) next.delete(task.id)
        else next.add(task.id)
      }
      return next
    })
    setLastCheckedIndex(index)
  }

  const toggleAllChecked = () => {
    setSelectedIds((prev) => {
      const allSelected = rows.length > 0 && rows.every((t) => t.id != null && prev.has(t.id))
      if (allSelected) return new Set()
      return new Set(rows.map((t) => t.id!).filter((id) => id != null))
    })
  }

  const clearSelection = () => setSelectedIds(new Set())

  const runBulk = async (fn: () => Promise<void>) => {
    await fn()
    clearSelection()
  }

  const shownCount = Math.min(rows.length, visibleRows)
  const listNav = {
    onNext: () => setCursor((i) => Math.min(i + 1, Math.max(shownCount - 1, 0))),
    onPrev: () => setCursor((i) => Math.max(i - 1, 0)),
    onActivate: () => {
      const t = rows[Math.min(cursor, shownCount - 1)]
      if (t) openEditTask(t)
    },
    onCreate: () => openCreateTask(),
  }
  useListNav(listNav)

  // Esc vacía la selección y Ctrl/Cmd+A selecciona todas las filas filtradas (fuera de campos y diálogos).
  const selectionKeys = useRef({ rows, selected: selectedIds.size })
  useEffect(() => {
    selectionKeys.current = { rows, selected: selectedIds.size }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { rows, selected } = selectionKeys.current
      if (e.defaultPrevented || document.querySelector('[role="dialog"], [role="menu"]')) return
      const t = e.target as HTMLElement | null
      if (t?.closest('input:not([type="checkbox"]), textarea, select, [contenteditable="true"]')) return
      if (e.key === 'Escape' && selected > 0) {
        e.preventDefault()
        setSelectedIds(new Set())
      } else if (e.key.toLowerCase() === 'a' && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && rows.length > 0) {
        e.preventDefault()
        setSelectedIds(new Set(rows.map((r) => r.id!).filter((id) => id != null)))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-6 lg:p-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text">Tareas</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleNewView}>
            <Plus size={14} strokeWidth={2} /> Nueva vista
          </Button>
          <Button onClick={() => openCreateTask()}>
            <Plus size={14} strokeWidth={2} /> Nueva tarea
          </Button>
        </div>
      </header>

      <TaskViewTabs
        views={views}
        activeId={effectiveViewId}
        onSelect={setActiveViewId}
        onDeleted={(id) => {
          if (activeViewId === id) setActiveViewId(null)
          if (draft?.viewId === id) setDraft(null)
        }}
      />

      {activeView && (
        <>
          {activeDraft && (
            <Card className="flex flex-wrap items-center gap-2 bg-bg-soft p-3" role="status">
              <span className="text-xs font-semibold text-text">Vista modificada sin guardar</span>
              <span className="text-xs text-text-muted">Los cambios solo se ven aquí hasta que los guardes.</span>
              <div className="ml-auto flex gap-1.5">
                <Button variant="ghost" onClick={handleResetDraft} className="px-2.5 py-1 text-xs">
                  Restablecer
                </Button>
                <Button variant="secondary" onClick={() => void handleNewView()} className="px-2.5 py-1 text-xs">
                  Guardar como nueva
                </Button>
                <Button onClick={() => void handleSaveDraft()} className="px-2.5 py-1 text-xs">
                  Guardar en "{savedView?.name}"
                </Button>
              </div>
            </Card>
          )}

          <p aria-live="polite" className="sr-only">
            {selectedIds.size > 0 ? `${selectedIds.size} seleccionada${selectedIds.size === 1 ? '' : 's'}. Esc para quitar la selección.` : ''}
          </p>
          {selectedIds.size > 0 && (
            <TaskBulkBar
              selectedIds={selectedIds}
              projects={projects}
              tags={tags}
              runBulk={runBulk}
              clearSelection={clearSelection}
            />
          )}

          <TaskFilters
            view={activeView}
            projects={projects}
            tags={tags}
            open={showFilters}
            onToggleOpen={() => setShowFilters((v) => !v)}
            patchFilters={patchFilters}
            toggleColumn={toggleColumn}
          />

          {allTasksQuery === undefined ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : rows.length === 0 ? (
            allTasks.length === 0 ? (
              <EmptyState
                icon={ListTodo}
                title="Aún no tienes tareas"
                description="Crea la primera aquí o créala desde cualquier pantalla con la tecla n."
                action={
                  <Button onClick={() => openCreateTask()}>
                    <Plus size={14} strokeWidth={2} /> Crear tarea
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={ListTodo}
                title="Nada en esta vista"
                description="Ninguna tarea cumple sus filtros. Prueba otra vista o cambia los filtros."
                action={
                  activeDraft ? (
                    <Button variant="secondary" onClick={handleResetDraft}>
                      Deshacer cambios de filtros
                    </Button>
                  ) : (
                    <Button variant="secondary" onClick={() => setShowFilters(true)}>
                      Ver filtros
                    </Button>
                  )
                }
              />
            )
          ) : (
            <TaskTable
              view={activeView}
              shownRows={shownRows}
              totalRows={rows.length}
              cursor={cursor}
              today={today}
              projectsById={projectsById}
              tagsById={tagsById}
              selectedIds={selectedIds}
              allSelected={rowsAllSelected}
              someSelected={rowsSomeSelected}
              onToggleAll={toggleAllChecked}
              onToggleRow={toggleRowChecked}
              onSort={toggleSort}
              onOpen={openEditTask}
              onShowMore={() => setVisibleRows((n) => n + ROWS_PAGE_SIZE)}
            />
          )}
        </>
      )}
    </div>
  )
}