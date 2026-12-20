import { toggleTaskDone, undoTaskCompletion } from '../../db/repositories/tasks'
import { useToastStore } from '../../lib/toastStore'
import { ACHIEVEMENTS_BY_KEY } from '../../lib/achievements'

/** Thin wrapper around toggleTaskDone that surfaces the XP/celebration and unlocked achievements as
 * toasts — mismo patrón que `logHabitWithFeedback`/`toggleGoalDoneWithFeedback`. Al completar siempre
 * sale un aviso con «Deshacer» (con XP, el de celebración; sin XP, uno normal). El aviso no celebra:
 * la única celebración es la de la fila (`useCelebratedToggle`). */
export async function toggleTaskDoneWithFeedback(id: number, title: string) {
  const result = await toggleTaskDone(id)
  const push = useToastStore.getState().push

  if (result.done) {
    const action = { label: 'Deshacer', onClick: () => void undoTaskCompletion(id, result.spawnedOccurrenceId) }
    if (result.xpDelta > 0) {
      push({
        title: '¡Tarea completada!',
        description: `"${title}" — +${result.xpDelta} XP`,
        icon: 'zap',
        variant: 'celebrate',
        action,
      })
    } else {
      push({ title: 'Tarea completada', description: `"${title}"`, icon: 'target', action })
    }
  }

  if (result.leveledUp) {
    push({ title: `¡Nivel ${result.newLevel}!`, description: 'Subiste de nivel.', icon: 'star' })
  }
  for (const key of result.unlockedAchievements) {
    const def = ACHIEVEMENTS_BY_KEY.get(key)
    if (def) push({ title: def.title, description: def.description, icon: def.icon })
  }

  return result
}
