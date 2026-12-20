import { Celebration } from '../../design/primitives'
import { cn } from '../../lib/cn'
import { PRIORITY_NAMES } from '../../lib/priority'
import { PriorityBars } from './PriorityBars'
import { TaskCheck } from './TaskCheck'
import { TaskQuickMenu } from './TaskQuickMenu'
import { useCelebratedToggle } from './useCelebratedToggle'
import type { Task } from '../../db/types'

/** Fila de tarea en lista (Línea): completar, prioridad, título y menú. La usan Proyectos y, desde 3.5,
 *  el gesto de deslizar. La tabla de Tareas usa las mismas piezas (`TaskCheck`, `TaskQuickMenu`) en celdas. */
export function TaskRow({ task, onOpen, className }: { task: Task; onOpen: () => void; className?: string }) {
  const done = task.status === 'done'
  const { play, toggle } = useCelebratedToggle()
  return (
    <div
      className={cn(
        'relative flex min-h-row items-center gap-2.5 overflow-hidden rounded-md border border-border bg-surface px-3 text-ui hover:bg-surface-hover max-md:min-h-11',
        className,
      )}
    >
      <TaskCheck done={done} title={task.title} onToggle={() => void toggle(task)} />
      {task.priority && (
        <span className="flex shrink-0 items-center" title={PRIORITY_NAMES[task.priority]}>
          <PriorityBars p={task.priority} />
          <span className="sr-only">{PRIORITY_NAMES[task.priority]}</span>
        </span>
      )}
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          'min-w-0 flex-1 truncate py-1.5 text-left hover:underline hover:underline-offset-4',
          done ? 'text-text-muted line-through' : 'text-text',
        )}
      >
        {task.title}
      </button>
      <TaskQuickMenu task={task} />
      <Celebration play={play} />
    </div>
  )
}
