import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../db/schema'
import { createHabit } from '../../db/repositories/habits'
import { usePluginsStore } from '../plugins/pluginsStore'
import { useToastStore } from '../../lib/toastStore'
import { XP_PER_COMPLETION } from '../../lib/xp'
import { logHabitWithFeedback } from './actions'

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
  usePluginsStore.getState().setStored(undefined)
  useToastStore.setState({ toasts: [] })
})

const habit = { name: 'Meditar', icon: 'sparkles', color: '#5058c8', type: 'binary' as const, weekdays: [] }

describe('logHabitWithFeedback · avisos de XP (#193)', () => {
  it('con gamification encendido el aviso dice el XP y ofrece «Deshacer»', async () => {
    const id = await createHabit(habit)
    await logHabitWithFeedback(id, '2026-11-19', 1)
    const toast = useToastStore.getState().toasts[0]
    expect(toast.description).toBe(`+${XP_PER_COMPLETION} XP`)
    expect(toast.action?.label).toBe('Deshacer')
  })

  it('con gamification apagado no hay aviso de XP, pero sí «Deshacer»', async () => {
    usePluginsStore.getState().setStored({ gamification: false })
    const id = await createHabit(habit)
    await logHabitWithFeedback(id, '2026-11-19', 1)
    const toast = useToastStore.getState().toasts[0]
    expect(toast.title).toBe('Meditar')
    expect(toast.description ?? '').not.toContain('XP')
    expect(toast.action?.label).toBe('Deshacer')
  })
})
