import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, ChevronDown, ChevronRight, Clock, History, Pencil, Plus, Sparkles, Star, Trash2, Unlink } from 'lucide-react'
import { db } from '../../db/schema'
import { cn } from '../../lib/cn'
import { Card, Icon, RingProgress } from '../../design/primitives'
import type { RingSegment } from '../../design/primitives/RingProgress'
import type { Attribute, Goal, Task } from '../../db/types'
import { createTask } from '../../db/repositories/tasks'
import { toggleTaskDoneWithFeedback } from '../tasks/actions'
import {
  getChildGoals,
  linkTaskToGoal,
  setPriorityGoal,
  trashGoal,
  unlinkTaskFromGoal,
} from '../../db/repositories/goals'
import { toggleGoalDoneWithFeedback } from './goalActions'
import { computeGoalProgress, computeGoalSegments, isGoalAtRisk } from './goalProgress'
import { goalElapsedRatio } from '../../lib/periods'
import { useGoalFormStore } from './goalFormStore'
import { useAiAvailable } from '../ai/useAiAvailable'
import { useAiSuggestStore } from '../ai/aiSuggestStore'

/** Solo tareas vivas: `goal.taskIds` sigue apuntando a las que están en la papelera (para poder
 * restaurarlas con su vínculo intacto), pero no deben listarse — `computeGoalSegments` ya las omite
 * del progreso y la lista tiene que cuadrar con el contador. */
function useGoalTasks(goal: Goal) {
  return useLiveQuery(
    async (): Promise<(Task | undefined)[]> =>
      goal.taskIds.length ? (await db.tasks.bulkGet(goal.taskIds)).filter((t) => t?.deletedAt === 0) : [],
    [goal.taskIds.join(',')],
  )
}

function useChildGoals(goal: Goal): Goal[] | undefined {
  return useLiveQuery((): Promise<Goal[]> => (goal.id != null ? getChildGoals(goal.id) : Promise.resolve([])), [goal.id])
}

interface GoalCardProps {
  goal: Goal
  attributes: Attribute[]
  /** Nested week goals are rendered compact, without their own expandable sub-goal affordance. */
  nested?: boolean
}

export function GoalCard({ goal, attributes, nested = false }: GoalCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')

  const tasks = useGoalTasks(goal)
  const childrenQuery = useChildGoals(goal)
  const children = childrenQuery ?? []
  // Mientras cargan tareas o sub-objetivos el progreso sería 0: no se marca «en riesgo» ni se cuenta.
  const loaded = tasks !== undefined && childrenQuery !== undefined
  const segments = computeGoalSegments(tasks ?? [], children)
  const progress = computeGoalProgress(goal, segments)
  const ringSegments: RingSegment[] = segments.map((s) => ({
    key: s.key,
    done: s.done,
    variant: s.kind === 'week-goal' ? 'week' : 'task',
  }))
  const elapsed = goalElapsedRatio(goal.period, goal.periodKey, goal.createdAt)
  const atRisk = loaded && !goal.done && isGoalAtRisk(progress.ratio, elapsed)
  const attribute = attributes.find((a) => a.id === goal.attributeId)

  const openEdit = useGoalFormStore((s) => s.openEdit)
  const openCreate = useGoalFormStore((s) => s.openCreate)
  const { available: aiAvailable } = useAiAvailable()
  const openAiSuggest = useAiSuggestStore((s) => s.openFor)
  // Entrada en línea (variante B del issue #60): solo en el hueco más claro, un objetivo abierto vacío.
  const liveTaskCount = (tasks ?? []).filter(Boolean).length
  const suggestInline = aiAvailable && loaded && !goal.done && liveTaskCount === 0 && children.length === 0
  const proposeTasks = () => goal.id != null && openAiSuggest({ kind: 'goalTasks', goalId: goal.id })

  const handleAddTask = async () => {
    const trimmed = newTaskTitle.trim()
    if (!trimmed || !goal.id) return
    const taskId = await createTask({ title: trimmed })
    await linkTaskToGoal(goal.id, taskId)
    setNewTaskTitle('')
  }

  const handleAddSubGoal = () => {
    if (!goal.id) return
    openCreate({ period: 'week', periodKey: goal.periodKey, parentGoalId: goal.id })
  }

  const handleDelete = () => {
    void trashGoal(goal.id!)
  }

  return (
    <Card className={cn('relative overflow-hidden p-4', goal.isPriority && 'border-accent/40', nested && 'p-3')}>
      {/* El color del área es un dato de la persona: filete de 2 px, nunca superficie (DESIGN.md). */}
      {attribute && (
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5" style={{ backgroundColor: attribute.color }} />
      )}
      <div className="flex items-start gap-3">
        <button
          onClick={() => toggleGoalDoneWithFeedback(goal.id!, goal.title)}
          type="button"
          className="-m-1 shrink-0 p-1 max-md:-m-1.5 max-md:p-2.5"
          aria-pressed={goal.done}
          aria-label={`${goal.done ? 'Marcar como pendiente' : 'Marcar como cumplido'}: ${goal.title}`}
          title={goal.done ? 'Marcar como pendiente' : 'Marcar como cumplido'}
        >
          <RingProgress
            value={goal.done ? 1 : progress.ratio}
            segments={goal.done ? undefined : ringSegments}
            size={nested ? 36 : 48}
            strokeWidth={nested ? 3 : 4}
          >
            {goal.done && <Icon name="trophy" size={nested ? 14 : 18} className="text-accent" />}
          </RingProgress>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                'font-semibold text-text',
                nested ? 'text-sm' : 'text-base',
                goal.done && 'text-text-faint line-through',
              )}
            >
              {goal.title}
            </span>
            {goal.carriedFromGoalId != null && (
              <span title="Arrastrado desde la revisión semanal">
                <History size={12} className="text-text-muted" aria-label="Arrastrado desde la revisión semanal" />
              </span>
            )}
            {goal.done && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-text">
                <Icon name="trophy" size={12} aria-hidden="true" /> Cumplido
              </span>
            )}
            {goal.isPriority && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-text">
                <Star size={12} fill="currentColor" aria-hidden="true" /> Principal
              </span>
            )}
            {atRisk && (
              <span
                className="inline-flex items-center gap-1 text-xs text-text-muted"
                title="Va más lento que el tiempo que ha pasado del periodo"
              >
                <Clock size={12} aria-hidden="true" /> Va con retraso
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-muted">
            {loaded && progress.source === 'segments' && (
              <span className="tabular-nums">
                {progress.done}/{progress.total} completado{progress.total === 1 ? '' : 's'}
              </span>
            )}
            {suggestInline && (
              <button type="button" onClick={proposeTasks} className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
                <Sparkles size={12} strokeWidth={1.75} aria-hidden="true" /> Sin tareas · Proponer tareas
              </button>
            )}
            {attribute && (
              <span className="inline-flex items-center gap-1 text-text-muted">
                <span style={{ color: attribute.color }} aria-hidden="true">
                  <Icon name={attribute.icon} size={12} />
                </span>
                {attribute.name}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setPriorityGoal(goal.id!)}
            aria-pressed={!!goal.isPriority}
            aria-label={goal.isPriority ? 'Quitar como objetivo principal' : 'Marcar como objetivo principal'}
            title={goal.isPriority ? 'Quitar como objetivo principal' : 'Marcar como objetivo principal'}
            className={cn('rounded-sm p-1.5 max-md:p-3', goal.isPriority ? 'text-accent-text' : 'text-text-muted hover:text-text')}
          >
            <Star size={15} fill={goal.isPriority ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            aria-label={expanded ? `Plegar "${goal.title}"` : `Desplegar "${goal.title}"`}
            className="rounded-sm p-1.5 text-text-muted hover:text-text max-md:p-3"
          >
            {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-border pt-3">
          {goal.notes && <p className="text-sm text-text-muted">{goal.notes}</p>}

          {!nested && children.length > 0 && (
            <div className="space-y-2">
              {children.map((child) => (
                <GoalCard key={child.id} goal={child} attributes={attributes} nested />
              ))}
            </div>
          )}

          {(tasks ?? []).length > 0 && (
            <ul className="space-y-1">
              {(tasks ?? []).map(
                (t) =>
                  t && (
                    <li key={t.id} className="flex items-center gap-2 text-sm">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={t.status === 'done'}
                        aria-label={t.title}
                        onClick={() => toggleTaskDoneWithFeedback(t.id!, t.title)}
                        className="-m-2 grid shrink-0 place-items-center p-2 max-md:-m-3.5 max-md:p-3.5"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'grid size-4 place-items-center rounded-full border',
                            t.status === 'done' ? 'border-accent bg-accent text-on-accent' : 'border-text-faint',
                          )}
                        >
                          {t.status === 'done' && <Check size={10} strokeWidth={3} />}
                        </span>
                      </button>
                      <span className={cn('min-w-0 flex-1 truncate', t.status === 'done' && 'text-text-faint line-through')}>
                        {t.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => unlinkTaskFromGoal(goal.id!, t.id!)}
                        aria-label={`Desvincular "${t.title}" del objetivo`}
                        title="Desvincular (la tarea no se borra)"
                        className="shrink-0 rounded-sm p-1 text-text-muted hover:text-text max-md:p-3"
                      >
                        <Unlink size={13} />
                      </button>
                    </li>
                  ),
              )}
            </ul>
          )}

          <div className="flex gap-1.5">
            <input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddTask()}
              aria-label={`Añadir tarea vinculada a "${goal.title}"`}
              placeholder="Añadir tarea vinculada…"
              autoComplete="off"
              className="h-7 flex-1 rounded-sm max-md:h-11 border border-border bg-surface px-2.5 text-sm text-text placeholder:text-text-muted focus:border-accent"
            />
            <button
              type="button"
              onClick={handleAddTask}
              aria-label="Añadir tarea"
              className="grid size-7 place-items-center rounded-sm max-md:size-11 border border-border text-text-muted hover:bg-surface-hover hover:text-text"
            >
              <Plus size={13} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
            <button
              onClick={() => openEdit(goal)}
              className="flex items-center gap-1 font-medium text-text-muted hover:text-text max-md:min-h-11"
            >
              <Pencil size={12} /> Editar
            </button>
            {aiAvailable && !goal.done && (
              <button onClick={proposeTasks} className="flex items-center gap-1 font-medium text-accent-text hover:underline max-md:min-h-11">
                <Sparkles size={12} strokeWidth={1.75} /> Proponer tareas
              </button>
            )}
            {!nested && goal.period === 'month' && (
              <button
                onClick={handleAddSubGoal}
                className="flex items-center gap-1 font-medium text-text-muted hover:text-text max-md:min-h-11"
              >
                <Plus size={12} /> Objetivo de semana
              </button>
            )}
            <button onClick={handleDelete} className="flex items-center gap-1 font-medium text-danger hover:underline max-md:min-h-11">
              <Trash2 size={12} /> Eliminar
            </button>
          </div>
        </div>
      )}
    </Card>
  )
}
