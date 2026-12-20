// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { db } from '../../db/schema'
import { Timeline } from './Timeline'

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
})

describe('Timeline compacta', () => {
  it('arranca compacta y el botón expande y contrae el día completo', async () => {
    render(<Timeline date="2026-11-19" />)
    const expand = await screen.findByRole('button', { name: /Ver día completo/ })
    expect(expand.getAttribute('aria-expanded')).toBe('false')
    // Otro día sin tareas: franja desde el inicio del día (07:00 a 12:00).
    expect(screen.queryByText('22:00')).toBeNull()
    expect(screen.getByText('07:00')).toBeTruthy()

    fireEvent.click(expand)
    const collapse = screen.getByRole('button', { name: /Solo las próximas horas/ })
    expect(collapse.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('22:00')).toBeTruthy()

    fireEvent.click(collapse)
    expect(screen.queryByText('22:00')).toBeNull()
  })
})
