// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { db } from '../../db/schema'
import { createTask } from '../../db/repositories/tasks'
import { getOrCreateSettings } from '../../db/repositories/settings'
import { dateKey } from '../../lib/dates'
import { useTaskFormStore } from '../tasks/taskFormStore'
import { MonthView } from './MonthView'
import { mockViewport } from './testMedia'

afterEach(cleanup)

const today = dateKey(new Date())

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
  await getOrCreateSettings()
  useTaskFormStore.setState({ open: false, task: undefined })
  mockViewport(1280)
})

async function seed(n: number) {
  for (let i = 1; i <= n; i++) await createTask({ title: `Tarea ${i}`, status: 'planned', scheduledDate: today })
}

describe('MonthView', () => {
  it('no anida controles interactivos', async () => {
    await seed(5)
    const { container } = render(
      <MemoryRouter>
        <MonthView />
      </MemoryRouter>,
    )
    await screen.findByRole('button', { name: 'Tarea 1' })
    expect(container.querySelectorAll('button button, button a, a button, a a, [role="button"]').length).toBe(0)
  })

  it('el chip abre la ficha de la tarea', async () => {
    await seed(1)
    render(
      <MemoryRouter>
        <MonthView />
      </MemoryRouter>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Tarea 1' }))
    expect(useTaskFormStore.getState().open).toBe(true)
    expect(useTaskFormStore.getState().task?.title).toBe('Tarea 1')
  })

  it('el número del día crea una tarea en esa fecha', async () => {
    render(
      <MemoryRouter>
        <MonthView />
      </MemoryRouter>,
    )
    const todayButton = (await screen.findAllByRole('button', { name: /^Nueva tarea el / })).find(
      (b) => b.getAttribute('aria-current') === 'date',
    )!
    fireEvent.click(todayButton)
    expect(useTaskFormStore.getState().open).toBe(true)
    expect(useTaskFormStore.getState().prefill?.scheduledDate).toBe(today)
  })

  it('«+N más» es un enlace al día', async () => {
    await seed(5)
    render(
      <MemoryRouter>
        <MonthView />
      </MemoryRouter>,
    )
    const more = await screen.findByRole('link', { name: '+2 más' })
    expect(more.getAttribute('href')).toBe(`/?d=${today}`)
  })

  it('en móvil el día con tareas enlaza a Hoy con el recuento en el nombre', async () => {
    mockViewport(375)
    await seed(2)
    render(
      <MemoryRouter>
        <MonthView />
      </MemoryRouter>,
    )
    const link = await screen.findByRole('link', { name: /2 tareas el .*, ver el día/ })
    expect(link.getAttribute('href')).toBe(`/?d=${today}`)
    expect(screen.queryByRole('button', { name: 'Tarea 1' })).toBeNull()
  })
})
