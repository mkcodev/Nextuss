// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { db } from '../../db/schema'
import { createTask, getUnscheduledTasks } from '../../db/repositories/tasks'
import { useTaskFormStore } from '../tasks/taskFormStore'
import { UnscheduledTray } from './UnscheduledTray'

afterEach(cleanup)

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
  useTaskFormStore.setState({ open: false, task: undefined })
})

describe('UnscheduledTray', () => {
  it('el título es un botón que abre la ficha y la fila no añade paradas de Tab', async () => {
    await createTask({ title: 'Primera', status: 'planned' })
    render(<UnscheduledTray date="2026-11-19" />)
    const open = await screen.findByRole('button', { name: 'Primera' })
    expect(open.closest('[draggable="true"]')?.hasAttribute('tabindex')).toBe(false)
    fireEvent.click(open)
    expect(useTaskFormStore.getState().open).toBe(true)
  })

  it('Alt+flecha abajo con el foco en el título reordena la tarea', async () => {
    await createTask({ title: 'Primera', status: 'planned' })
    await createTask({ title: 'Segunda', status: 'planned' })
    render(<UnscheduledTray date="2026-11-19" />)
    const first = await screen.findByRole('button', { name: 'Primera' })
    fireEvent.keyDown(first, { key: 'ArrowDown', altKey: true })
    await waitFor(async () => {
      const titles = (await getUnscheduledTasks('2026-11-19')).map((t) => t.title)
      expect(titles).toEqual(['Segunda', 'Primera'])
    })
  })
})
