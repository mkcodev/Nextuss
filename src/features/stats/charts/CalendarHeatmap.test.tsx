// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CalendarHeatmap } from './CalendarHeatmap'

afterEach(cleanup)

const props = { from: '2026-03-01', to: '2026-03-14', values: { '2026-03-14': 1 } }

describe('CalendarHeatmap', () => {
  it('con onDayClick cada día es un botón con nombre y hay un solo punto de tabulación', () => {
    const onDayClick = vi.fn()
    render(<CalendarHeatmap {...props} onDayClick={onDayClick} formatTooltip={(date) => `día ${date}`} />)
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(14)
    expect(buttons.filter((b) => b.tabIndex === 0).map((b) => b.getAttribute('aria-label'))).toEqual(['día 2026-03-14'])
    fireEvent.click(screen.getByRole('button', { name: 'día 2026-03-10' }))
    expect(onDayClick).toHaveBeenCalledWith('2026-03-10')
  })

  it('las flechas mueven el foco un día o una semana', () => {
    render(<CalendarHeatmap {...props} onDayClick={() => {}} />)
    const day = (date: string) => screen.getByRole('button', { name: date })
    day('2026-03-14').focus()
    fireEvent.keyDown(day('2026-03-14'), { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(day('2026-03-07'))
    fireEvent.keyDown(day('2026-03-07'), { key: 'ArrowUp' })
    expect(document.activeElement).toBe(day('2026-03-06'))
    expect(day('2026-03-06').tabIndex).toBe(0)
  })

  it('sin onDayClick es una imagen sin botones', () => {
    render(<CalendarHeatmap {...props} />)
    expect(screen.getByRole('img')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
