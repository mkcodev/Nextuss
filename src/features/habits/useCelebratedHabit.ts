import { useCallback } from 'react'
import { create } from 'zustand'
import { useCelebrationEnabled } from '../../lib/useCelebrationEnabled'
import { logHabitWithFeedback } from './actions'

interface HabitCelebrationState {
  /** Hábito cuya tarjeta debe celebrar y contador que cambia en cada celebración. */
  habitId: number | null
  tick: number
  celebrate: (habitId: number) => void
}

const useHabitCelebrationStore = create<HabitCelebrationState>((set) => ({
  habitId: null,
  tick: 0,
  celebrate: (habitId) => set((s) => ({ habitId, tick: s.tick + 1 })),
}))

/** Valor para `<Celebration play={...}>` de la tarjeta de un hábito (null si no le toca). */
export function useHabitCelebrationPlay(habitId: number | undefined): number | null {
  return useHabitCelebrationStore((s) => (habitId != null && s.habitId === habitId ? s.tick : null))
}

/** Registrar un hábito desde la UI (clic o atajo) y, si toca, lanzar la microcelebración de su tarjeta.
 *  Solo celebra la transición de «sin cumplir» a «cumplido» que pide la persona con este `log`: bajar el
 *  valor, deshacer desde el aviso, importar, cargar o sincronizar no pasan por aquí y no celebran. En
 *  cantidad y duración celebra al llegar a la meta, no en cada paso. Con `celebrationEnabled` apagado
 *  (o aún cargando), tampoco. */
export function useCelebratedHabit() {
  const enabled = useCelebrationEnabled()
  const log = useCallback(
    async (habitId: number, date: string, value: number) => {
      const result = await logHabitWithFeedback(habitId, date, value)
      if (result.newlyCompleted && enabled) useHabitCelebrationStore.getState().celebrate(habitId)
      return result
    },
    [enabled],
  )
  return { log }
}

export type LogHabit = ReturnType<typeof useCelebratedHabit>['log']
