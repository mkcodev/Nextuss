import { ChevronDown, ChevronUp } from 'lucide-react'
import { Card, Checkbox, Input, Select } from '../../design/primitives'
import { cn } from '../../lib/cn'
import { PRIORITY_NAMES } from '../../lib/priority'
import { PriorityBars } from './PriorityBars'
import { COLUMN_LABELS, STATUS_LABELS, toggleInArray } from './taskViewLabels'
import type { Project, Tag, TaskColumnKey, TaskStatus, TaskView } from '../../db/types'

/** Panel plegable de filtros y columnas. Edita el borrador de la vista, no la guardada. */
export function TaskFilters({
  view,
  projects,
  tags,
  open,
  onToggleOpen,
  patchFilters,
  toggleColumn,
}: {
  view: TaskView
  projects: Project[]
  tags: Tag[]
  open: boolean
  onToggleOpen: () => void
  patchFilters: (changes: Partial<TaskView['filters']>) => void
  toggleColumn: (col: TaskColumnKey) => void
}) {
  return (
    <Card className="p-3.5">
      <button
        onClick={() => onToggleOpen()}
        className="flex w-full items-center justify-between text-xs font-semibold text-text-muted"
      >
        Filtros y columnas
        {open ? <ChevronUp size={13} strokeWidth={2} /> : <ChevronDown size={13} strokeWidth={2} />}
      </button>

      {open && (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">Estado</label>
            <div className="flex flex-wrap gap-1">
              {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => patchFilters({ status: toggleInArray(view.filters.status, s) })}
                  className={cn(
                    'rounded-md border px-2 py-1 text-xs font-medium',
                    view.filters.status?.includes(s)
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-border text-text-faint',
                  )}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">Prioridad</label>
            <div className="flex flex-wrap gap-1">
              {[1, 2, 3, 4].map((p) => (
                <button
                  key={p}
                  onClick={() => patchFilters({ priority: toggleInArray(view.filters.priority, p) })}
                  type="button"
                  aria-pressed={!!view.filters.priority?.includes(p)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-sm border px-2 py-1 text-xs font-medium',
                    view.filters.priority?.includes(p)
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-border text-text-muted hover:text-text',
                  )}
                >
                  <PriorityBars p={p} /> {PRIORITY_NAMES[p]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">Proyecto</label>
            <Select
              value={view.filters.projectId === null ? '__none__' : (view.filters.projectId ?? '')}
              onChange={(e) => {
                const v = e.target.value
                patchFilters({ projectId: v === '' ? undefined : v === '__none__' ? null : Number(v) })
              }}
            >
              <option value="">Todos</option>
              <option value="__none__">Sin proyecto</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">Etiquetas</label>
            <div className="flex flex-wrap gap-1">
              {tags.length === 0 && <span className="text-xs text-text-faint">Sin etiquetas todavía.</span>}
              {tags.map((t) => (
                <button
                  key={t.id}
                  onClick={() => patchFilters({ tagIds: toggleInArray(view.filters.tagIds, t.id!) })}
                  className={cn(
                    'rounded-full border px-2 py-0.5 text-xs',
                    view.filters.tagIds?.includes(t.id!)
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-border text-text-faint',
                  )}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">Rango de fechas</label>
            <div className="flex items-center gap-1">
              <Select
                value={view.filters.dateField ?? 'scheduledDate'}
                onChange={(e) => patchFilters({ dateField: e.target.value as 'scheduledDate' | 'dueDate' })}
                className="!py-1.5 text-xs"
              >
                <option value="scheduledDate">Programada</option>
                <option value="dueDate">Límite</option>
              </Select>
            </div>
            <div className="mt-1 flex items-center gap-1">
              <Input
                type="date"
                value={view.filters.dateFrom ?? ''}
                onChange={(e) => patchFilters({ dateFrom: e.target.value || undefined })}
                className="!px-2 !text-xs"
              />
              <span className="text-text-faint">→</span>
              <Input
                type="date"
                value={view.filters.dateTo ?? ''}
                onChange={(e) => patchFilters({ dateTo: e.target.value || undefined })}
                className="!px-2 !text-xs"
              />
            </div>
            <label className="mt-1.5 flex items-center gap-1.5 text-xs text-text-muted">
              <Checkbox
                checked={!!view.filters.overdueOnly}
                onChange={(e) => patchFilters({ overdueOnly: e.target.checked })}
              />
              Solo atrasadas
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">Columnas visibles</label>
            <div className="flex flex-wrap gap-1">
              {(Object.keys(COLUMN_LABELS) as TaskColumnKey[]).map((c) => (
                <button
                  key={c}
                  onClick={() => toggleColumn(c)}
                  className={cn(
                    'rounded-md border px-2 py-1 text-xs font-medium',
                    view.columns.includes(c)
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-border text-text-faint',
                  )}
                >
                  {COLUMN_LABELS[c]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}
