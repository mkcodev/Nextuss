import { AlertTriangle, Clock } from 'lucide-react'
import { formatDuration } from '../../lib/dates'
import { useDailyCapacity } from './useDailyCapacity'

/** `onlyWarn`: solo el aviso de exceso. En el hoy real, "Tiempo de hoy" ya da el tiempo libre contando
 * desde ahora, y el cálculo de aquí (jornada entera) contradecía ese número. */
export function CapacityBanner({ date, onlyWarn = false }: { date: string; onlyWarn?: boolean }) {
  const { scheduledMin, availableMin, overCapacity } = useDailyCapacity(date)
  if (scheduledMin === 0 || (onlyWarn && !overCapacity)) return null

  // Sin role="alert": el aviso aparece al cargar y no debe interrumpir al lector de pantalla.
  if (overCapacity) {
    return (
      <div role="status" className="flex items-center gap-2.5 rounded-md border border-border-strong px-3 py-2">
        <AlertTriangle size={15} strokeWidth={2} className="shrink-0 text-warning" aria-hidden="true" />
        <p className="text-ui text-text-muted">
          Has planificado <span className="font-medium tabular-nums text-text">{formatDuration(scheduledMin)}</span> de
          tareas, más de lo que cabe en tu horario ({formatDuration(availableMin)}).
        </p>
      </div>
    )
  }

  return (
    <div role="status" className="flex items-center gap-2.5 rounded-md border border-border px-3 py-2">
      <Clock size={15} strokeWidth={2} className="shrink-0 text-text-muted" aria-hidden="true" />
      <p className="text-ui text-text-muted">
        Te quedan <span className="font-medium tabular-nums text-text">{formatDuration(availableMin - scheduledMin)}</span>{' '}
        libres.
      </p>
    </div>
  )
}
