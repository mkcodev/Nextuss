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

describe('TaskRow · deslizar para completar', () => {
  function mockMedia(matches: boolean) {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
  }

  it('en táctil estrecho muestra la capa «Completar» tras la fila', async () => {
    mockMedia(true)
    const id = await createTask({ title: 'Escribir informe' })
    render(<TaskRow task={(await getTask(id))!} onOpen={() => {}} />)
    expect(screen.getByText('Completar')).toBeTruthy()
    vi.unstubAllGlobals()
  })

  it('sin táctil estrecho (escritorio) no hay capa ni gesto', async () => {
    mockMedia(false)
    const id = await createTask({ title: 'Escribir informe' })
    render(<TaskRow task={(await getTask(id))!} onOpen={() => {}} />)
    expect(screen.queryByText('Completar')).toBeNull()
    vi.unstubAllGlobals()
  })
})
