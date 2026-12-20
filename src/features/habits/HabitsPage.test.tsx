// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { db } from '../../db/schema'
import { createHabit, listHabits } from '../../db/repositories/habits'
import { getOrCreateSettings } from '../../db/repositories/settings'
import { HabitsPage } from './HabitsPage'

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
})

const base = { icon: 'sparkles', color: '#5058c8', type: 'binary' as const, weekdays: [] }

describe('HabitsPage · Subir/Bajar (2.5.7)', () => {
  it('reordena sin arrastrar y desactiva Subir en el primero y Bajar en el último', async () => {
    await getOrCreateSettings() // una liveQuery de solo lectura no puede crear la fila de ajustes
    await createHabit({ ...base, name: 'Meditar' })
    await createHabit({ ...base, name: 'Leer' })
    await createHabit({ ...base, name: 'Correr' })
    render(
      <MemoryRouter>
        <HabitsPage />
      </MemoryRouter>,
    )

    await screen.findByRole('button', { name: 'Subir Leer' })
    expect((screen.getByRole('button', { name: 'Subir Meditar' }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Bajar Correr' }) as HTMLButtonElement).disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Subir Leer' }))
    await waitFor(async () =>
      expect((await listHabits()).map((h) => h.name)).toEqual(['Leer', 'Meditar', 'Correr']),
    )

    // La lista se repinta desde la base de datos: se espera a que Meditar ya no sea el primero.
    await waitFor(() =>
      expect((screen.getByRole('button', { name: 'Subir Meditar' }) as HTMLButtonElement).disabled).toBe(false),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Bajar Meditar' }))
    await waitFor(async () =>
      expect((await listHabits()).map((h) => h.name)).toEqual(['Leer', 'Correr', 'Meditar']),
    )
  })
})
