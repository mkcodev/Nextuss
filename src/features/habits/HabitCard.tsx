import { Check, Flame, Minus, Plus, Shield } from 'lucide-react'
import { Card, Celebration, Icon, IconButton, ProgressBar } from '../../design/primitives'
import { cn } from '../../lib/cn'
import { useCelebratedHabit, useHabitCelebrationPlay } from './useCelebratedHabit'
import type { HabitWithStats } from './useHabitsWithStats'

interface HabitCardProps {
  entry: HabitWithStats
  date: string
  onEdit?: () => void
  selected?: boolean
}

const STEP_BY_UNIT: Record<string, number> = { min: 5 }

/** Amplía la zona de toque a 44 px en móvil sin cambiar lo que se ve (en escritorio no hace falta). */
const TOUCH_44 = "relative after:absolute after:-inset-1 after:content-[''] md:after:hidden"
/** Igual para los botones de 30 px (restar/sumar): +16 px dan 46. */
const TOUCH_44_SMALL = "relative after:absolute after:-inset-2 after:content-[''] md:after:hidden"

export function HabitCard({ entry, date, onEdit, selected }: HabitCardProps) {
  const { habit, log, streak } = entry
  const value = log?.value ?? 0
  const completed = log?.completed ?? false

  const step = habit.unit ? (STEP_BY_UNIT[habit.unit] ?? 1) : 1
  const { log: logHabit } = useCelebratedHabit()
  const play = useHabitCelebrationPlay(habit.id)

  const setValue = (next: number) => {
    void logHabit(habit.id!, date, Math.max(0, next))
  }

  const toggle = () => {
    void logHabit(habit.id!, date, completed ? 0 : 1)
  }

  return (
    <Card
      className={cn(
        'group relative flex items-center gap-3.5 overflow-hidden p-3.5 transition-colors hover:border-border-strong',
        completed && 'border-accent/30 bg-accent-soft/40',
        // Selección de teclado (j/k): gris de fila seleccionada, no un anillo índigo que parezca "hecho" o foco.
        selected && 'border-border-strong bg-surface-hover',
      )}
    >
      {/* El color del hábito es un dato de la persona: filete de 2 px, nunca superficie (DESIGN.md). */}
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5" style={{ backgroundColor: habit.color }} />
      <button
        type="button"
        onClick={onEdit}
        className={cn(
          TOUCH_44,
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-bg-soft text-text-muted transition-colors hover:border-border-strong hover:text-text',
        )}
        title="Editar hábito"
        aria-label={`Editar hábito ${habit.name}`}
      >
        <Icon name={habit.icon} size={18} strokeWidth={1.75} />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium text-text" title={habit.name}>
            {habit.name}
          </p>
          {streak.current > 0 && (
            <span className="flex shrink-0 items-center gap-0.5 text-xs font-medium tabular-nums text-text-muted">
              <Flame size={12} strokeWidth={2} />
              {streak.current}
            </span>
          )}
          {log?.shieldUsed && (
            <span title="Día protegido por un escudo de racha">
              <Shield size={12} strokeWidth={2} className="shrink-0 text-accent" />
            </span>
          )}
        </div>

        {(habit.type === 'quantity' || habit.type === 'duration') && (
          <div className="mt-1.5 flex items-center gap-2">
            <ProgressBar
              value={value / (habit.targetValue || 1)}
              className="h-1.5 min-w-10 max-w-[140px] flex-1"
            />
            <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-text-faint">
              {value}/{habit.targetValue} {habit.unit}
            </span>
          </div>
        )}
      </div>

      {(habit.type === 'binary' || habit.type === 'negative') && (
        <IconButton
          label={habit.type === 'negative' ? 'Marcar día limpio' : 'Marcar completado'}
          active={completed}
          aria-pressed={completed}
          onClick={toggle}
          className={cn(
            TOUCH_44,
            'h-9 w-9 rounded-full border-2 transition-colors',
            completed
              ? 'border-accent bg-accent text-on-accent'
              : 'border-border-strong text-transparent hover:border-accent',
          )}
        >
          <Check size={16} strokeWidth={2.5} />
        </IconButton>
      )}

      {(habit.type === 'quantity' || habit.type === 'duration') && (
        <div className="flex shrink-0 items-center gap-1">
          <IconButton label="Restar" className={TOUCH_44_SMALL} onClick={() => setValue(value - step)}>
            <Minus size={14} strokeWidth={2} />
          </IconButton>
          <span className="w-8 text-center text-sm tabular-nums text-text">{value}</span>
          <IconButton label="Sumar" className={TOUCH_44_SMALL} onClick={() => setValue(value + step)}>
            <Plus size={14} strokeWidth={2} />
          </IconButton>
        </div>
      )}
      <Celebration play={play} />
    </Card>
  )
}
