import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../db/schema'
import { createTask } from '../../db/repositories/tasks'
import { useToastStore } from '../../lib/toastStore'
import { toggleTaskDoneWithFeedback } from './actions'

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
  useToastStore.setState({ toasts: [] })
})

describe('toggleTaskDoneWithFeedback', () => {
  it('con XP: aviso de celebración con «Deshacer»', async () => {
    const id = await createTask({ title: 'Escribir', scheduledDate: '2026-11-19' })
    await toggleTaskDoneWithFeedback(id, 'Escribir')
    const toast = useToastStore.getState().toasts[0]
    expect(toast.variant).toBe('celebrate')
    expect(toast.action?.label).toBe('Deshacer')
  })

  it('sin XP (subtarea): aviso normal con «Deshacer» que reabre la tarea', async () => {
    const parentId = await createTask({ title: 'Padre', scheduledDate: '2026-11-19' })
    const id = await createTask({ title: 'Escribir', parentId })
    await toggleTaskDoneWithFeedback(id, 'Escribir')
    const toast = useToastStore.getState().toasts[0]
    expect(toast.title).toBe('Tarea completada')
    expect(toast.variant).toBeUndefined()
    toast.action!.onClick()
    await new Promise((r) => setTimeout(r, 50))
    expect((await db.tasks.get(id))?.status).toBe('planned')
  })

  it('al reabrir no sale aviso', async () => {
    const id = await createTask({ title: 'Escribir', scheduledDate: '2026-11-19' })
    await toggleTaskDoneWithFeedback(id, 'Escribir')
    useToastStore.setState({ toasts: [] })
    await toggleTaskDoneWithFeedback(id, 'Escribir')
    expect(useToastStore.getState().toasts).toHaveLength(0)
  })
})
