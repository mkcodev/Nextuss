// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { db } from '../../db/schema'
import { createRoutine, listRoutines } from '../../db/repositories/routines'
import { RoutinesPage } from './RoutinesPage'

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
})

const base = { icon: 'sunrise', color: '#5058c8', steps: [], weekdays: [] }

describe('RoutinesPage · Subir/Bajar (2.5.7)', () => {
  it('reordena sin arrastrar y desactiva los extremos', async () => {
    await createRoutine({ ...base, name: 'Mañana' })
    await new Promise((r) => setTimeout(r, 2)) // sortKey es Date.now()
    await createRoutine({ ...base, name: 'Noche' })
    render(
      <MemoryRouter>
        <RoutinesPage />
      </MemoryRouter>,
    )

    await screen.findByRole('button', { name: 'Subir Noche' })
    expect((screen.getByRole('button', { name: 'Subir Mañana' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Bajar Noche' }) as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Subir Noche' }))
    await waitFor(async () => expect((await listRoutines()).map((r) => r.name)).toEqual(['Noche', 'Mañana']))
  })
})
