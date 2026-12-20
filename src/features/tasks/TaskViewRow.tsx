import { Check } from 'lucide-react'
import { Checkbox } from '../../design/primitives'
import { cn } from '../../lib/cn'
import { formatShortDate } from '../../lib/dates'
import { PRIORITY_NAMES } from '../../lib/priority'
import { PriorityBars } from './PriorityBars'
import { TaskQuickMenu } from './TaskQuickMenu'
import { toggleTaskDoneWithFeedback } from './actions'
import type { Task, TaskColumnKey } from '../../db/types'

const HOURS = new Intl.NumberFormat('es', { maximumFractionDigits: 1 })

export function TaskViewRow({
  task,
  columns,
  project,
  taskTags,
  onOpen,
  selected,
  onToggleChecked,
  active,
  today,
}: {
  active: boolean
  today: string
  task: Task
  columns: TaskColumnKey[]
  project?: { name: string; color: string }
  taskTags: { id?: number; name: string }[]
  onOpen: () => void
  selected: boolean
  onToggleChecked: (shiftKey: boolean) => void
}) {
  const done = task.status === 'done'
  return (
    <tr
      ref={(el) => {
        if (active && el && el.getBoundingClientRect().top > 0) el.scrollIntoView({ block: 'nearest' })
      }}
      data-active={active || undefined}
      className={cn(
        'group h-10 border-b border-border last:border-0 hover:bg-surface-hover',
        (selected || active) && 'bg-surface-hover',
        active && 'shadow-[inset_2px_0_0_var(--color-accent)]',
      )}
    >
      <td className="px-4 py-1.5" onClick={(e) => e.stopPropagation()}>
        <Checkbox
          checked={selected}
          onChange={() => {}}
          onClick={(e) => onToggleChecked(e.shiftKey)}
          aria-label={`Seleccionar "${task.title}"`}
        />
      </td>
      <td className="px-3 py-1.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            role="checkbox"
            aria-checked={done}
            aria-label={`Completar "${task.title}"`}
            onClick={() => void toggleTaskDoneWithFeedback(task.id!, task.title)}
            className={cn(
              'grid size-4 shrink-0 place-items-center rounded-full border-[1.5px]',
              done ? 'border-accent bg-accent text-on-accent' : 'border-text-muted hover:border-text',
            )}
          >
            {done && <Check size={10} strokeWidth={3} />}
          </button>
          <button
            type="button"
            onClick={onOpen}
            className={cn('truncate text-left text-text hover:underline hover:underline-offset-4', done && 'text-text-muted line-through')}
          >
            {task.title}
          </button>
        </div>
      </td>
      {columns.map((col) => (
        <td key={col} className="px-3 py-1.5 text-ui whitespace-nowrap text-text-muted">
          {col === 'priority' && task.priority && (
            <span className="flex items-center gap-1.5" title={PRIORITY_NAMES[task.priority]}>
              <PriorityBars p={task.priority} />
              <span className="sr-only">{PRIORITY_NAMES[task.priority]}</span>
            </span>
          )}
          {col === 'project' && project && (
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: project.color }} />
              {project.name}
            </span>
          )}
          {col === 'tags' && taskTags.length > 0 && (
            <span className="flex flex-wrap gap-1">
              {taskTags.map((t) => (
                <span key={t.id} className="rounded-full border border-border px-1.5 py-0.5 text-xs">
                  {t.name}
                </span>
              ))}
            </span>
          )}
          {col === 'scheduledDate' && task.scheduledDate && (
            // Atrasada: la fecha en naranja (solo el texto, sin fondo de alarma).
            <span className={cn('tabular-nums', !done && task.scheduledDate < today && 'text-warning')}>{formatShortDate(task.scheduledDate)}</span>
          )}
          {col === 'dueDate' && task.dueDate && formatShortDate(task.dueDate)}
          {col === 'estimateMin' && task.estimateMin != null && <span className="tabular-nums">{task.estimateMin < 60 ? `${task.estimateMin} min` : `${HOURS.format(task.estimateMin / 60)} h`}</span>}
        </td>
      ))}
      <td className="px-3 py-1.5 text-right">
        <TaskQuickMenu task={task} />
      </td>
    </tr>
  )
}
