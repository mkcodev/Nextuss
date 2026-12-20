import { Check } from 'lucide-react'
import { cn } from '../../lib/cn'

/** Círculo de completar de una tarea (Línea). Visible a 18 px; el área de toque llega a 44 px en móvil
 *  y a 28 px en escritorio, sin mover el diseño. Solo presenta: quien lo usa decide cómo completar. */
export function TaskCheck({ done, title, onToggle }: { done: boolean; title: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={done ? `Reabrir "${title}"` : `Completar "${title}"`}
      onClick={onToggle}
      className={cn(
        'relative grid size-[18px] shrink-0 place-items-center rounded-full border-[1.5px] transition-colors',
        'after:absolute after:-inset-3.5 after:content-[""] md:after:-inset-1.5',
        done ? 'border-accent bg-accent text-on-accent' : 'border-text-muted hover:border-text',
      )}
    >
      {done && <Check size={11} strokeWidth={3} />}
    </button>
  )
}
