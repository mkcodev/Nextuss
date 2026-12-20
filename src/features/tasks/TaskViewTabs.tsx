import { useState } from 'react'
import { Check, Pencil, Trash2, X } from 'lucide-react'
import { DropIndicator } from '../../design/primitives'
import { cn } from '../../lib/cn'
import { useDragReorder } from '../../lib/useDragReorder'
import { reorderNeighbors, type DropPosition } from '../../lib/reorder'
import { deleteTaskView, moveTaskViewBetween, updateTaskView } from '../../db/repositories/taskViews'
import type { TaskView } from '../../db/types'

const VIEW_DRAG_MIME = 'application/x-nextuss-taskview'

/** Barra de vistas guardadas: elegir, renombrar, borrar (con confirmación) y reordenar arrastrando. */
export function TaskViewTabs({
  views,
  activeId,
  onSelect,
  onDeleted,
}: {
  views: TaskView[]
  activeId: number | null
  onSelect: (id: number) => void
  /** Tras borrar: la página limpia la vista activa y el borrador si eran de esta vista. */
  onDeleted: (id: number) => void
}) {
  const [renamingId, setRenamingId] = useState<number | null>(null)
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<number | null>(null)

  const handleMoveView = (draggedId: number, targetId: number, position: DropPosition) => {
    const n = reorderNeighbors(views, (v) => v.id, draggedId, targetId, position)
    if (n) void moveTaskViewBetween(draggedId, n.before, n.after)
  }
  const dnd = useDragReorder({
    mime: VIEW_DRAG_MIME,
    orientation: 'horizontal',
    onMove: handleMoveView,
    ids: views.map((v) => v.id!),
    labelOf: (id) => views.find((v) => v.id === id)?.name ?? 'Vista',
  })

  const handleDeleteView = async (view: TaskView) => {
    setConfirmingDeleteId(null)
    await deleteTaskView(view.id!)
    onDeleted(view.id!)
  }

  return (
    <div role="group" aria-label="Vistas" className="flex flex-wrap items-center gap-1.5">
      {views.map((view) => (
        <div
          key={view.id}
          {...dnd.rowProps(view.id!)}
          className={cn(
            'relative flex cursor-grab items-center gap-1.5 rounded-sm border px-2.5 py-1 text-ui font-medium transition-opacity active:cursor-grabbing',
            dnd.dragging(view.id!) && 'opacity-40',
            activeId === view.id
              ? 'border-border-strong bg-surface-hover text-text'
              : 'border-border text-text-muted hover:text-text',
          )}
        >
          {renamingId === view.id ? (
            <input
              autoFocus
              defaultValue={view.name}
              onBlur={(e) => {
                const name = e.target.value.trim()
                if (name) updateTaskView(view.id!, { name })
                setRenamingId(null)
              }}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              className="w-24 border-b border-accent bg-transparent outline-none"
            />
          ) : (
            <button type="button" aria-current={activeId === view.id ? 'true' : undefined} onClick={() => onSelect(view.id!)}>
              {view.name}
            </button>
          )}
          {confirmingDeleteId === view.id ? (
            <>
              <button
                onClick={() => void handleDeleteView(view)}
                aria-label={`Confirmar eliminar la vista ${view.name}`}
                className="text-danger hover:opacity-80"
              >
                <Check size={12} strokeWidth={2} />
              </button>
              <button
                onClick={() => setConfirmingDeleteId(null)}
                aria-label="Cancelar"
                className="text-text-faint hover:text-text"
              >
                <X size={12} strokeWidth={2} />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setRenamingId(view.id!)}
                aria-label={`Renombrar la vista ${view.name}`}
                className="text-text-faint hover:text-text"
              >
                <Pencil size={12} strokeWidth={2} />
              </button>
              <button
                onClick={() => setConfirmingDeleteId(view.id!)}
                aria-label={`Eliminar la vista ${view.name}`}
                className="text-text-faint hover:text-danger"
              >
                <Trash2 size={12} strokeWidth={2} />
              </button>
            </>
          )}
          <DropIndicator position={dnd.dropPosition(view.id!)} orientation="horizontal" />
        </div>
      ))}
    </div>
  )
}
