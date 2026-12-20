import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Repeat } from 'lucide-react'
import { getUnscheduledTasks, createTask, getSubtasks, moveTaskBetween } from '../../db/repositories/tasks'
import { listTags } from '../../db/repositories/tags'
import { useTaskFormStore } from '../tasks/taskFormStore'
import { toggleTaskDoneWithFeedback } from '../tasks/actions'
import { cn } from '../../lib/cn'
import { formatDuration } from '../../lib/dates'
import { PRIORITY_NAMES } from '../../lib/priority'
import { PriorityBars } from '../tasks/PriorityBars'
import { TaskCheck } from '../tasks/TaskCheck'
import { TaskQuickMenu } from '../tasks/TaskQuickMenu'
import type { Tag, Task } from '../../db/types'
import { TASK_DRAG_MIME } from './constants'
import { DropIndicator, Input } from '../../design/primitives'
import { useDragReorder } from '../../lib/useDragReorder'
import { reorderNeighbors, type DropPosition } from '../../lib/reorder'
import { DEFAULT_ENTITY_COLOR } from '../../lib/colors'

function SubtaskRow({ subtask, onOpen }: { subtask: Task; onOpen: (t: Task) => void }) {
  const done = subtask.status === 'done'
  return (
    <div className="ml-4 flex items-center gap-2 rounded-md border border-border bg-bg-soft px-2.5 py-1.5 max-md:min-h-11">
      <TaskCheck
        done={done}
        title={subtask.title}
        onToggle={() => void toggleTaskDoneWithFeedback(subtask.id!, subtask.title)}
      />
      <button
        type="button"
        onClick={() => onOpen(subtask)}
        className={cn('min-w-0 flex-1 truncate py-0.5 text-left text-ui', done ? 'text-text-muted line-through' : 'text-text')}
      >
        {subtask.title}
      </button>
    </div>
  )
}

function TaskRow({
  task,
  onOpen,
  tagsById,
  dnd,
}: {
  task: Task
  onOpen: (t: Task) => void
  tagsById: Map<number, Tag>
  dnd: ReturnType<typeof useDragReorder>
}) {
  const subtasks = useLiveQuery(() => (task.id ? getSubtasks(task.id) : Promise.resolve([])), [task.id]) ?? []
  const done = subtasks.filter((s) => s.status === 'done').length
  const tags = task.tagIds.map((id) => tagsById.get(id)).filter((t): t is Tag => !!t)

  return (
    <div className="space-y-1.5">
      <div
        {...dnd.rowProps(task.id!)}
        title="Arrastra al timeline para programarla, o sobre otra tarea para reordenar. También puedes abrirla y ponerle hora."
        className={cn(
          'relative flex min-h-row cursor-grab items-center gap-2 rounded-md border border-border bg-surface px-3 py-1.5 transition-colors hover:border-border-strong active:cursor-grabbing max-md:min-h-11',
          dnd.dragging(task.id!) && 'opacity-40',
        )}
      >
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: task.color ?? DEFAULT_ENTITY_COLOR }} />
        {task.priority && (
<span className="flex shrink-0 items-center" title={PRIORITY_NAMES[task.priority]}>
            <PriorityBars p={task.priority} />
            <span className="sr-only">{PRIORITY_NAMES[task.priority]}</span>
          </span>
        )}
        {/* Botón estirado: la fila entera abre la ficha con ratón o teclado. Es la única parada de Tab de la fila;
            Alt+flechas llega a `rowProps.onKeyDown` porque el evento sube desde este botón. */}
        <button
          type="button"
          onClick={() => onOpen(task)}
          className="min-w-0 flex-1 truncate text-left text-ui text-text after:absolute after:inset-0 after:rounded-md after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent"
        >
          {task.title}
        </button>
        {task.recurrenceId && <Repeat size={11} strokeWidth={2} aria-hidden="true" className="shrink-0 text-text-faint" />}
        {tags.map((tag) => (
          <span
            key={tag.id}
            className="shrink-0 rounded-full border border-border px-1.5 py-0.5 text-xs text-text-muted"
          >
            {tag.name}
          </span>
        ))}
        {subtasks.length > 0 && (
          <span className="shrink-0 text-xs tabular-nums text-text-muted">
            {done}/{subtasks.length}
          </span>
        )}
        <span className="shrink-0 text-xs tabular-nums text-text-muted">{formatDuration(task.estimateMin ?? 30)}</span>
        <span className="relative z-10 flex">
          <TaskQuickMenu task={task} />
        </span>
        <DropIndicator position={dnd.dropPosition(task.id!)} />
      </div>
      {subtasks.map((s) => (
        <SubtaskRow key={s.id} subtask={s} onOpen={onOpen} />
      ))}
    </div>
  )
}

export function UnscheduledTray({ date }: { date: string }) {
  const tasks = useLiveQuery(() => getUnscheduledTasks(date), [date])
  const tags = useLiveQuery(() => listTags(), []) ?? []
  const tagsById = new Map(tags.map((t) => [t.id!, t]))
  const openEdit = useTaskFormStore((s) => s.openEdit)
  const [quickTitle, setQuickTitle] = useState('')

  const handleQuickAdd = async () => {
    const title = quickTitle.trim()
    if (!title) return
    await createTask({ title, status: 'planned' })
    setQuickTitle('')
  }

  const handleMove = (draggedId: number, targetId: number, position: DropPosition) => {
    if (!tasks) return
    const n = reorderNeighbors(tasks, (t) => t.id, draggedId, targetId, position)
    if (n) void moveTaskBetween(draggedId, n.before, n.after)
  }
  const dnd = useDragReorder({
    mime: TASK_DRAG_MIME,
    onMove: handleMove,
    ids: tasks?.map((t) => t.id!),
    labelOf: (id) => tasks?.find((t) => t.id === id)?.title ?? 'Tarea',
  })

  return (
    <div className="space-y-2">
      <div className="flex gap-1.5">
        <Input
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleQuickAdd()}
          placeholder="Añadir tarea…"
          className="flex-1 !px-3"
        />
        <button
          onClick={handleQuickAdd}
          type="button"
          aria-label="Añadir tarea"
          className="flex items-center justify-center rounded-md border border-border px-2 text-text-muted hover:bg-surface-hover hover:text-text max-md:min-w-11"
        >
          <Plus size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      {tasks?.length === 0 && (
        <p className="text-ui text-text-muted">Sin tareas pendientes de planificar.</p>
      )}

      <div className="space-y-2">
        {tasks?.map((t) => (
          <TaskRow key={t.id} task={t} onOpen={openEdit} tagsById={tagsById} dnd={dnd} />
        ))}
      </div>
    </div>
  )
}
