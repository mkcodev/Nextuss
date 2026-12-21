import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../db/schema'
import { createGoal } from '../../db/repositories/goals'
import { usePluginsStore } from '../plugins/pluginsStore'
import { useToastStore } from '../../lib/toastStore'
import { XP_PER_GOAL_WEEK } from '../../lib/xp'
import { toggleGoalDoneWithFeedback } from './goalActions'

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
  usePluginsStore.getState().setStored(undefined)
  useToastStore.setState({ toasts: [] })
})

describe('toggleGoalDoneWithFeedback · avisos de XP (#193)', () => {
  it('con gamification encendido el aviso dice el XP', async () => {
    const id = await createGoal({ period: 'week', periodKey: '2026-W39', title: 'Semana' })
    await toggleGoalDoneWithFeedback(id, 'Semana')
    expect(useToastStore.getState().toasts[0].description).toBe(`"Semana" — +${XP_PER_GOAL_WEEK} XP`)
  })

  it('con gamification apagado el aviso no menciona XP', async () => {
    usePluginsStore.getState().setStored({ gamification: false })
    const id = await createGoal({ period: 'week', periodKey: '2026-W39', title: 'Semana' })
    await toggleGoalDoneWithFeedback(id, 'Semana')
    const toast = useToastStore.getState().toasts[0]
    expect(toast.title).toBe('¡Objetivo cumplido!')
    expect(toast.description).not.toContain('XP')
  })
})
