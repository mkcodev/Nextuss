// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { db } from '../../db/schema'
import { createTask } from '../../db/repositories/tasks'
import { getOrCreateSettings } from '../../db/repositories/settings'
import { TaskForm } from './TaskForm'
import { useTaskFormStore } from './taskFormStore'
import type { Task } from '../../db/types'

afterEach(cleanup)

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
  // Los ajustes existen siempre en la app; sin ellos, una lectura viva intenta crearlos y falla.
  await getOrCreateSettings()
  useTaskFormStore.setState({ open: false, task: undefined })
})

describe('TaskForm: completar desde la ficha', () => {
  it('«Marcar como hecha» completa la tarea y el botón pasa a «Reabrir»', async () => {
    const id = await createTask({ title: 'Corta', status: 'planned' })
    const task = (await db.tasks.get(id)) as Task
    useTaskFormStore.getState().openEdit(task)
    render(<TaskForm />)

    fireEvent.click(await screen.findByRole('button', { name: /Marcar como hecha/ }))
    await waitFor(async () => expect((await db.tasks.get(id))?.status).toBe('done'))
    expect(await screen.findByRole('button', { name: /Reabrir/ })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Reabrir/ }))
    await waitFor(async () => expect((await db.tasks.get(id))?.status).not.toBe('done'))
  })
})
