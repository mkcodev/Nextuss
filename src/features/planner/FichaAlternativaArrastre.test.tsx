// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { db } from '../../db/schema'
import { createTask } from '../../db/repositories/tasks'
import { getOrCreateSettings } from '../../db/repositories/settings'
import { TaskForm } from '../tasks/TaskForm'
import { useTaskFormStore } from '../tasks/taskFormStore'
import type { Task } from '../../db/types'

afterEach(cleanup)

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
  await getOrCreateSettings()
  useTaskFormStore.setState({ open: false, task: undefined })
})

// WCAG 2.5.7: mover un bloque de día u hora arrastrando tiene esta alternativa sin arrastre.
describe('alternativa al arrastre: la ficha cambia día, hora y duración', () => {
  it('guardar con otro día y otra hora reprograma el bloque conservando la estimación', async () => {
    const id = await createTask({
      title: 'Bloque',
      status: 'planned',
      estimateMin: 60,
      scheduledDate: '2026-01-05',
      scheduledStart: '09:00',
      scheduledEnd: '10:00',
    })
    useTaskFormStore.getState().openEdit((await db.tasks.get(id)) as Task)
    render(<TaskForm />)

    // Duración: el chip de estimación es un control con nombre y teclado.
    expect(await screen.findByRole('button', { name: /^Estimación:/ })).toBeTruthy()

    fireEvent.click(await screen.findByRole('button', { name: /^Fecha:/ }))
    fireEvent.change(await screen.findByLabelText('Día'), { target: { value: '2026-01-07' } })
    fireEvent.change(screen.getByLabelText('Hora'), { target: { value: '14:30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar tarea' }))

    await waitFor(async () => {
      const t = await db.tasks.get(id)
      expect(t?.scheduledDate).toBe('2026-01-07')
      expect(t?.scheduledStart).toBe('14:30')
      expect(t?.scheduledEnd).toBe('15:30')
    })
  })
})
