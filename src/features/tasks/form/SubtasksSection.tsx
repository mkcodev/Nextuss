import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, m, useReducedMotion } from 'motion/react'
import { listItemMotion } from '../../../design/primitives'
import { Check, Plus, X } from 'lucide-react'
import { cn } from '../../../lib/cn'
import { useSubmitGuard } from '../../../lib/useSubmitGuard'
import { createTask, getSubtasks, trashTask } from '../../../db/repositories/tasks'
import { toggleTaskDoneWithFeedback } from '../actions'
import type { Task } from '../../../db/types'

interface SubtasksSectionProps {
  /** Tarea existente: las subtareas se leen y escriben en la base al momento. */
  taskId?: number
  /** Tarea nueva: las subtareas se guardan aquí y se crean al crear la tarea. */
  pending: string[]
  onPendingChange: (next: string[]) => void
  onOpen: (task: Task) => void
  /** Si se da, abrir una subtarea está bloqueado y se muestra este aviso (p. ej. la tarea padre tiene
   *  cambios sin guardar: abrir la subtarea los descartaría). */
  openBlockedReason?: string
}

export function SubtasksSection({ taskId, pending, onPendingChange, onOpen, openBlockedReason }: SubtasksSectionProps) {
  const [draft, setDraft] = useState('')
  const reduceMotion = useReducedMotion()
  const stored = useLiveQuery(() => (taskId ? getSubtasks(taskId) : Promise.resolve([] as Task[])), [taskId]) ?? []

  const [blockedShown, setBlockedShown] = useState(false)
  // Protegido contra doble Enter (creaba dos subtareas iguales).
  const [, add] = useSubmitGuard(async () => {
    const title = draft.trim()
    if (!title) return
    if (taskId) await createTask({ title, parentId: taskId, status: 'backlog' })
    else onPendingChange([...pending, title])
    setDraft('')
  })

  const circle = (done: boolean) =>
    cn(
      'relative grid size-[18px] shrink-0 place-items-center rounded-full border-[1.5px]',
      done ? 'border-accent bg-accent text-on-accent' : 'border-text-muted',
    )

  return (
    <div>
      <ul className="space-y-0.5">
        <AnimatePresence initial={false}>
        {stored.map((s) => {
          const done = s.status === 'done'
          return (
            <m.li key={s.id} {...listItemMotion(reduceMotion)} className="group flex h-8 items-center gap-2.5 max-md:h-11">
              <button
                type="button"
                role="checkbox"
                aria-checked={done}
                aria-label={s.title}
                onClick={() => void toggleTaskDoneWithFeedback(s.id!, s.title)}
                className={cn(circle(done), 'after:absolute after:-inset-3.5 after:content-[""] md:after:-inset-1.5')}
              >
                {done && <Check size={11} strokeWidth={3} />}
              </button>
              <button
                type="button"
                onClick={() => (openBlockedReason ? setBlockedShown(true) : onOpen(s))}
                className={cn('min-w-0 flex-1 truncate text-left text-ui text-text hover:underline', done && 'text-text-muted line-through')}
              >
                {s.title}
              </button>
              <button
                type="button"
                onClick={() => void trashTask(s.id!)}
                aria-label={`Eliminar subtarea "${s.title}"`}
                className="grid size-6 shrink-0 place-items-center rounded-sm text-text-muted transition-opacity max-md:size-11 hover:text-danger [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
              >
                <X size={14} />
              </button>
            </m.li>
          )
        })}
        {pending.map((title, i) => (
          <m.li key={`${title}-${i}`} {...listItemMotion(reduceMotion)} className="group flex h-8 items-center gap-2.5 max-md:h-11">
            <span aria-hidden="true" className={circle(false)} />
            <span className="min-w-0 flex-1 truncate text-ui text-text">{title}</span>
            <button
              type="button"
              onClick={() => onPendingChange(pending.filter((_, j) => j !== i))}
              aria-label={`Quitar subtarea "${title}"`}
              className="grid size-6 shrink-0 place-items-center rounded-sm text-text-muted transition-opacity max-md:size-11 hover:text-danger [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
            >
              <X size={14} />
            </button>
          </m.li>
        ))}
        </AnimatePresence>
      </ul>
      {blockedShown && openBlockedReason && (
        <p role="status" className="mb-1 text-ui text-text-muted">
          {openBlockedReason}
        </p>
      )}
      <div className="flex h-8 items-center gap-2.5 max-md:h-11">
        <Plus size={16} strokeWidth={1.75} className="shrink-0 text-text-muted" aria-hidden="true" />
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              // Enter añade la subtarea; no envía el formulario de la tarea.
              e.preventDefault()
              void add()
            }
          }}
          aria-label="Nueva subtarea"
          placeholder="Añadir subtarea…"
          autoComplete="off"
          className="field-bare min-w-0 flex-1 border-b border-transparent bg-transparent text-ui text-text placeholder:text-text-muted focus:border-accent"
        />
      </div>
    </div>
  )
}
