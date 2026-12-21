import { useLiveQuery } from 'dexie-react-hooks'
import { Lightbulb, Undo2 } from 'lucide-react'
import { EmptyState } from '../../design/primitives'
import { db } from '../../db/schema'

/** Nombre legible de cada detector (`Insight.key`). Una clave sin entrada se muestra tal cual, para
 * que un detector nuevo nunca deje una fila ilegible o rota aquí. */
const INSIGHT_LABELS: Record<string, string> = {
  weekdayEffect: 'Efecto del día de la semana',
  energyVsOutput: 'Energía frente a rendimiento',
  moodVsHabits: 'Ánimo frente a hábitos',
  bestFocusHour: 'Mejor hora de foco',
  estimateBias: 'Sesgo de estimación',
  habitAtRisk: 'Hábito en riesgo',
  zombieAccumulation: 'Tareas que se aplazan mucho',
  goalCompletionRate: 'Ritmo de cumplimiento de objetivos',
  interruptionTrend: 'Tendencia de interrupciones',
  overcommitment: 'Sobrecarga de plan',
  streakFragility: 'Fragilidad de rachas',
  weekendCliff: 'Caída en fin de semana',
  newHabitStalling: 'Hábito nuevo estancado',
  recoverySpeed: 'Velocidad de recuperación',
}

/** Insights descartados con la (×) de la pestaña Insights / el dock — pieza a medida (#98 P5).
 * Restaurar = borrar la fila de `insightFeedback`; `useInsights` lo recoge en vivo. */
export function DismissedInsightsSettings() {
  // `dismissedAt` no está indexado y la tabla es diminuta: ordenar en memoria evita una migración.
  const dismissed = useLiveQuery(
    async () => (await db.insightFeedback.toArray()).sort((a, b) => b.dismissedAt - a.dismissedAt),
    [],
  )

  return (
    <div className="py-2.5">
      <p className="mb-2 text-xs text-text-muted">Restaura uno para que vuelva a aparecer cuando se cumpla.</p>
      {dismissed != null && dismissed.length === 0 && (
        <EmptyState icon={Lightbulb} title="No has descartado ningún insight" />
      )}
      {dismissed != null && dismissed.length > 0 && (
        <ul className="space-y-1.5">
          {dismissed.map((d) => (
            <li
              key={d.id}
              className="flex items-center gap-2 rounded-md border border-border bg-bg-soft px-3 py-1 text-ui md:py-2"
            >
              <span className="min-w-0 flex-1 truncate text-text">{INSIGHT_LABELS[d.key] ?? d.key}</span>
              <span className="shrink-0 text-xs tabular-nums text-text-muted">
                {new Date(d.dismissedAt).toLocaleDateString('es')}
              </span>
              <button
                type="button"
                onClick={() => db.insightFeedback.delete(d.id!)}
                className="flex min-h-11 shrink-0 items-center gap-1 text-xs font-medium text-accent-text hover:underline md:min-h-0"
              >
                <Undo2 size={12} strokeWidth={2} /> Restaurar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
