// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { addDays } from 'date-fns'
import { db } from '../../db/schema'
import { createTask } from '../../db/repositories/tasks'
import { getOrCreateSettings } from '../../db/repositories/settings'
import { dateKey } from '../../lib/dates'
import { WeekGrid } from './WeekGrid'
import { mockViewport } from './testMedia'

afterEach(cleanup)

// Semana fija lejos de hoy: sin línea de ahora ni día «hoy» que enturbien las comprobaciones.
const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(2026, 0, 5), i))

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
  await getOrCreateSettings()
  mockViewport(375)
})

async function overload() {
  const date = dateKey(days[2])
  await createTask({ title: 'Día entero', status: 'planned', scheduledDate: date, scheduledStart: '07:00', scheduledEnd: '22:00' })
  await createTask({ title: 'Una más', status: 'planned', scheduledDate: date, scheduledStart: '08:00', scheduledEnd: '09:00' })
}

describe('WeekGrid en móvil', () => {
  it('muestra una sola columna y la tira cambia de día', async () => {
    await createTask({ title: 'Del lunes', status: 'planned', scheduledDate: dateKey(days[0]), scheduledStart: '09:00', scheduledEnd: '10:00' })
    await createTask({ title: 'Del martes', status: 'planned', scheduledDate: dateKey(days[1]), scheduledStart: '09:00', scheduledEnd: '10:00' })
    render(<WeekGrid days={days} />)

    expect(await screen.findByRole('button', { name: /^Del lunes/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Del martes/ })).toBeNull()

    const strip = screen.getByRole('group', { name: 'Día de la semana' })
    expect(strip.querySelectorAll('button').length).toBe(7)
    fireEvent.click(strip.querySelectorAll('button')[1])
    expect(await screen.findByRole('button', { name: /^Del martes/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^Del lunes/ })).toBeNull()
    expect(strip.querySelectorAll('button')[1].getAttribute('aria-pressed')).toBe('true')
  })

  it('el día sobrecargado lo dice en el nombre del botón', async () => {
    await overload()
    render(<WeekGrid days={days} />)
    const strip = screen.getByRole('group', { name: 'Día de la semana' })
    await screen.findByRole('group', { name: 'Día de la semana' })
    await expect.poll(() => strip.querySelectorAll('button')[2].getAttribute('aria-label') ?? '').toMatch(/sobrecargado/)
    expect(strip.querySelectorAll('button')[0].getAttribute('aria-label')).not.toMatch(/sobrecargado/)
  })
})

describe('WeekGrid en escritorio', () => {
  it('siete columnas y el aviso de sobrecarga tiene texto', async () => {
    mockViewport(1280)
    await overload()
    render(<WeekGrid days={days} />)
    expect(screen.queryByRole('group', { name: 'Día de la semana' })).toBeNull()
    expect(await screen.findByText('Sobrecargado')).toBeTruthy()
    expect(await screen.findAllByRole('button', { name: /^Día entero/ })).toHaveLength(1)
  })
})
