import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Pencil, Play, Plus, Repeat } from 'lucide-react'
import { Button, DropIndicator, EmptyState, Icon, IconButton, MoveButtons, Skeleton } from '../../design/primitives'
import { getRoutine, getRoutineRunsForDate, listRoutines, moveRoutineBetween } from '../../db/repositories/routines'
import type { Routine, RoutineRun } from '../../db/types'
import { announce } from '../../lib/announce'
import { cn } from '../../lib/cn'
import { todayKey, WEEKDAY_LABELS_ES, WEEKDAY_ORDER_MON_FIRST } from '../../lib/dates'
import { reorderNeighbors, type DropPosition } from '../../lib/reorder'
import { useDragReorder } from '../../lib/useDragReorder'
import { useListNav } from '../../app/shortcuts/listNavStore'
import { startRoutine } from './actions'
import { useRoutineFormStore } from './routineFormStore'
import { useRoutinePlayerStore } from './routinePlayerStore'
import { formatMinutes, isRoutineDone, routineTotalMin } from './schedule'
import { createMorningRoutine } from './templates'
import { useSubmitGuard } from '../../lib/useSubmitGuard'

const ROUTINE_DRAG_MIME = 'application/x-nextuss-routine'

function scheduleLabel(routine: Routine): string {
  const days =
    routine.weekdays.length === 0 || routine.weekdays.length === 7
      ? 'todos los días'
      : routine.weekdays.length === 5 && [1, 2, 3, 4, 5].every((d) => routine.weekdays.includes(d))
        ? 'L-V'
        : WEEKDAY_ORDER_MON_FIRST.filter((d) => routine.weekdays.includes(d))
            .map((d) => WEEKDAY_LABELS_ES[d])
            .join(' ')
  return routine.startTime ? `${days} · ${routine.startTime}` : routine.weekdays.length ? days : 'sin hora'
}

export function RoutinesPage() {
  const routines = useLiveQuery(() => listRoutines(), [])
  const today = todayKey()
  const runsToday = useLiveQuery(() => getRoutineRunsForDate(today), [today]) ?? []
  const openCreate = useRoutineFormStore((s) => s.openCreate)
  const openEdit = useRoutineFormStore((s) => s.openEdit)
  const list = routines ?? []

  const [creatingTemplate, createFromTemplate] = useSubmitGuard(async () => {
    const id = await createMorningRoutine()
    const routine = await getRoutine(id)
    if (routine) openEdit(routine)
  })

  const handleMove = (draggedId: number, targetId: number, position: DropPosition) => {
    const n = reorderNeighbors(list, (r) => r.id, draggedId, targetId, position)
    if (n) void moveRoutineBetween(draggedId, n.before, n.after)
  }
  // Subir/Bajar con un toque (WCAG 2.5.7): misma función de movimiento que el arrastre y Alt+flechas.
  const moveBy = (index: number, direction: 'up' | 'down') => {
    const routine = list[index]
    const neighbor = list[direction === 'up' ? index - 1 : index + 1]
    if (!routine || !neighbor) return
    handleMove(routine.id!, neighbor.id!, direction === 'up' ? 'before' : 'after')
    announce(`${routine.name} movido a la posición ${direction === 'up' ? index : index + 2} de ${list.length}`)
  }
  const dnd = useDragReorder({
    mime: ROUTINE_DRAG_MIME,
    onMove: handleMove,
    ids: list.map((r) => r.id!),
    labelOf: (id) => list.find((r) => r.id === id)?.name ?? 'Rutina',
  })

  // j/k/Enter/c como en Proyectos: Enter empieza la rutina marcada.
  const [cursor, setCursor] = useState(0)
  const cursorIndex = Math.min(cursor, Math.max(list.length - 1, 0))
  useListNav({
    onNext: () => setCursor(Math.min(cursorIndex + 1, Math.max(list.length - 1, 0))),
    onPrev: () => setCursor(Math.max(cursorIndex - 1, 0)),
    onActivate: () => {
      const r = list[cursorIndex]
      if (r) void startRoutine(r)
    },
    onCreate: () => openCreate(),
  })

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6 lg:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text">Rutinas</h1>
          <p className="mt-0.5 text-sm text-text-muted">Secuencias de pasos con tiempo, para seguirlas sin pensar.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" className="max-md:h-11" loading={creatingTemplate} onClick={() => void createFromTemplate()}>
            Desde plantilla
          </Button>
          <Button className="max-md:h-11" onClick={() => openCreate()}>
            <Plus size={14} strokeWidth={2} /> Nueva rutina
          </Button>
        </div>
      </header>

      {routines === undefined && (
        <div className="space-y-2" aria-hidden="true">
          <Skeleton className="h-[66px] w-full" />
          <Skeleton className="h-[66px] w-full" />
        </div>
      )}

      {routines !== undefined && list.length === 0 && (
        <EmptyState
          icon={Repeat}
          title="Todavía no tienes rutinas"
          description="Por ejemplo, «Mañana»: vestirse 5 min, desayunar 15 min, preparar la mochila 5 min. Luego la sigues paso a paso con un temporizador."
          action={
            <Button onClick={() => openCreate()} className="text-xs max-md:h-11">
              <Plus size={13} strokeWidth={2} /> Crear rutina
            </Button>
          }
        />
      )}

      <ul className="space-y-2">
        {list.map((routine, i) => (
          <li
            key={routine.id}
            {...dnd.rowProps(routine.id!)}
            className={cn(
              'relative cursor-grab rounded-md transition-opacity active:cursor-grabbing',
              dnd.dragging(routine.id!) && 'opacity-40',
              i === cursorIndex && list.length > 1 && 'ring-1 ring-border-strong',
            )}
          >
            <RoutineRow
              routine={routine}
              runsToday={runsToday}
              move={list.length > 1 ? { index: i, count: list.length, onMove: (d) => moveBy(i, d) } : undefined}
            />
            <DropIndicator position={dnd.dropPosition(routine.id!)} />
          </li>
        ))}
      </ul>
    </div>
  )
}

interface RoutineRowProps {
  routine: Routine
  runsToday: RoutineRun[]
  move?: { index: number; count: number; onMove: (direction: 'up' | 'down') => void }
}

function RoutineRow({ routine, runsToday, move }: RoutineRowProps) {
  const openEdit = useRoutineFormStore((s) => s.openEdit)
  const activeId = useRoutinePlayerStore((s) => (s.finished ? null : s.routineId))
  const done = isRoutineDone(routine.id!, runsToday)
  const inProgress = activeId === routine.id
  const steps = routine.steps.length

  return (
    <div className="relative flex flex-wrap items-center gap-3 overflow-hidden rounded-md border border-border bg-surface px-4 py-3">
      {/* El color de la rutina es un dato de la persona: filete de 2 px, nunca superficie (DESIGN.md). */}
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5" style={{ backgroundColor: routine.color }} />
      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-bg-soft text-text-muted">
        <Icon name={routine.icon} size={17} strokeWidth={1.75} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-text" title={routine.name}>
          {routine.name}
        </p>
        <p className="text-xs tabular-nums text-text-muted sm:truncate">
          {steps} {steps === 1 ? 'paso' : 'pasos'} · {formatMinutes(routineTotalMin(routine))} · {scheduleLabel(routine)}
        </p>
        {done && !inProgress && (
          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-success">
            <Check size={13} strokeWidth={2.25} aria-hidden="true" /> Hecha hoy
          </p>
        )}
      </div>
      <div className="flex items-center gap-2 max-sm:w-full max-sm:justify-end">
        {move && <MoveButtons name={routine.name} index={move.index} count={move.count} onMove={move.onMove} className="flex items-center gap-1 max-sm:mr-auto" />}
        <IconButton label={`Editar ${routine.name}`} className="max-md:size-11" onClick={() => openEdit(routine)}>
          <Pencil size={14} strokeWidth={1.75} />
        </IconButton>
        <Button size="sm" className="max-md:h-11" variant={done && !inProgress ? 'secondary' : 'primary'} onClick={() => void startRoutine(routine)}>
          <Play size={13} strokeWidth={2} /> {inProgress ? 'Continuar' : done ? 'Repetir' : 'Empezar'}
        </Button>
      </div>
    </div>
  )
}
