// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { db } from '../../db/schema'
import { createTask } from '../../db/repositories/tasks'
import { useTaskFormStore } from '../tasks/taskFormStore'
import { TaskBlock } from './TaskBlock'
import type { Task } from '../../db/types'

afterEach(cleanup)

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
  useTaskFormStore.setState({ open: false, task: undefined })
})

async function renderBlock() {
  const id = await createTask({
    title: 'Escribir informe',
    status: 'planned',
    scheduledDate: '2026-11-19',
    scheduledStart: '09:00',
    scheduledEnd: '10:00',
  })
  const task = (await db.tasks.get(id)) as Task
  render(
    <TaskBlock
      task={task}
      dayStartHour={7}
      dayEndHour={22}
      lane={0}
      laneCount={1}
      columnWidth={null}
      columnCount={1}
      dayOffset={0}
      onCommit={() => {}}
    />,
  )
  return id
}

describe('TaskBlock', () => {
  it('el botón del bloque abre la ficha con el teclado y lleva hora en el nombre', async () => {
    await renderBlock()
    const open = screen.getByRole('button', { name: 'Escribir informe, 09:00–10:00' })
    fireEvent.click(open) // detail 0: activación por teclado
    expect(useTaskFormStore.getState().open).toBe(true)
  })

  it('pulsar el check completa la tarea y no abre la ficha', async () => {
    const id = await renderBlock()
    const check = screen.getByRole('checkbox', { name: /Completar "Escribir informe"/ })
    // Secuencia real de un toque: si el bloque la recibiera, el pointerup abriría la ficha.
    fireEvent.pointerDown(check)
    fireEvent.pointerUp(check)
    fireEvent.click(check)
    await waitFor(async () => expect((await db.tasks.get(id))?.status).toBe('done'))
    expect(useTaskFormStore.getState().open).toBe(false)
  })
})
