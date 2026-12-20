// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { db } from '../../db/schema'
import { createTask, getTask } from '../../db/repositories/tasks'
import { TaskRow } from './TaskRow'

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
})

describe('TaskRow', () => {
  it('completa con el círculo y ofrece reabrir; el título abre la ficha', async () => {
    const id = await createTask({ title: 'Escribir informe', priority: 2 })
    const onOpen = vi.fn()
    const { rerender } = render(<TaskRow task={(await getTask(id))!} onOpen={onOpen} />)

    fireEvent.click(screen.getByRole('button', { name: 'Escribir informe' }))
    expect(onOpen).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('checkbox', { name: 'Completar "Escribir informe"' }))
    await waitFor(async () => expect((await getTask(id))!.status).toBe('done'))

    rerender(<TaskRow task={(await getTask(id))!} onOpen={onOpen} />)
    expect(screen.getByRole('checkbox', { name: 'Reabrir "Escribir informe"' }).getAttribute('aria-checked')).toBe('true')
  })
})
