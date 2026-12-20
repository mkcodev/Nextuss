import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button, IconButton } from '../../design/primitives'

interface PeriodNavProps {
  /** Rango visible («17 dic – 23 dic», «diciembre 2026»). Se anuncia al cambiar de periodo. */
  label: string
  prevLabel: string
  nextLabel: string
  onPrev: () => void
  onNext: () => void
  /** Si no es null, aparece «Hoy» y vuelve al periodo actual. */
  onToday: (() => void) | null
  /** Pasa a `capitalize` el rango (el nombre del mes sale en minúscula). */
  capitalize?: boolean
}

const ARROW = 'size-11 md:size-8 p-0'

/** Cabecera de Semana y Mes: rango, «Hoy» y flechas. Zonas de toque de 44 px en móvil. */
export function PeriodNav({ label, prevLabel, nextLabel, onPrev, onNext, onToday, capitalize }: PeriodNavProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      <p
        aria-live="polite"
        className={`text-ui font-medium tabular-nums text-text-muted${capitalize ? ' capitalize' : ''}`}
      >
        {label}
      </p>
      <div className="flex items-center gap-1">
        {onToday && (
          <Button variant="ghost" size="sm" onClick={onToday} className="text-accent-text max-md:h-11">
            Hoy
          </Button>
        )}
        <IconButton label={prevLabel} onClick={onPrev} className={ARROW}>
          <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
        </IconButton>
        <IconButton label={nextLabel} onClick={onNext} className={ARROW}>
          <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
        </IconButton>
      </div>
    </div>
  )
}
