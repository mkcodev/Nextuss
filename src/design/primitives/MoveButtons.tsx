import { ChevronDown, ChevronUp } from 'lucide-react'
import { IconButton } from './IconButton'

interface MoveButtonsProps {
  /** Nombre del elemento, para las etiquetas («Subir Meditar»). */
  name: string
  /** Posición actual (desde 0) y total: en los extremos el botón correspondiente queda desactivado. */
  index: number
  count: number
  onMove: (direction: 'up' | 'down') => void
  className?: string
}

/** Forma de reordenar sin arrastrar (WCAG 2.5.7): subir o bajar un elemento una posición con un solo
 *  toque. Complementa al arrastre (`useDragReorder`) y a Alt+flechas; quien lo usa llama a la misma
 *  función de movimiento y anuncia el resultado. Zona de toque de 44 px en móvil. */
export function MoveButtons({ name, index, count, onMove, className }: MoveButtonsProps) {
  const size = 'p-1.5 max-md:size-11 disabled:opacity-30'
  return (
    <div role="group" aria-label={`Mover ${name}`} className={className ?? 'flex items-center gap-1'}>
      <IconButton
        label={`Subir ${name}`}
        className={size}
        disabled={index <= 0}
        onClick={() => onMove('up')}
      >
        <ChevronUp size={14} strokeWidth={2} aria-hidden="true" />
      </IconButton>
      <IconButton
        label={`Bajar ${name}`}
        className={size}
        disabled={index >= count - 1}
        onClick={() => onMove('down')}
      >
        <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
      </IconButton>
    </div>
  )
}
