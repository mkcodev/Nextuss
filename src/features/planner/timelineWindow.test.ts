import { describe, expect, it } from 'vitest'
import { compactWindow, overlapsWindow } from './timelineWindow'

describe('compactWindow', () => {
  it('centra 1 h antes y 3 h después de la hora actual', () => {
    expect(compactWindow(7, 22, 10 * 60 + 30)).toEqual({ startHour: 9, endHour: 14 })
  })
  it('se acota al inicio del día', () => {
    expect(compactWindow(7, 22, 7 * 60 + 10)).toEqual({ startHour: 7, endHour: 12 })
    expect(compactWindow(7, 22, 5 * 60)).toEqual({ startHour: 7, endHour: 12 })
  })
  it('se acota al final del día', () => {
    expect(compactWindow(7, 22, 21 * 60 + 30)).toEqual({ startHour: 17, endHour: 22 })
    expect(compactWindow(7, 22, 23 * 60 + 30)).toEqual({ startHour: 17, endHour: 22 })
  })
  it('sin ancla empieza al inicio del día', () => {
    expect(compactWindow(7, 22, null)).toEqual({ startHour: 7, endHour: 12 })
  })
  it('un día de 5 horas o menos se muestra entero', () => {
    expect(compactWindow(9, 14, 10 * 60)).toEqual({ startHour: 9, endHour: 14 })
  })
})

describe('overlapsWindow', () => {
  const win = { startHour: 9, endHour: 14 }
  it('dentro, parcial y fuera', () => {
    expect(overlapsWindow(10 * 60, 11 * 60, win)).toBe(true)
    expect(overlapsWindow(8 * 60 + 30, 9 * 60 + 30, win)).toBe(true)
    expect(overlapsWindow(13 * 60 + 30, 15 * 60, win)).toBe(true)
    expect(overlapsWindow(7 * 60, 9 * 60, win)).toBe(false)
    expect(overlapsWindow(14 * 60, 15 * 60, win)).toBe(false)
  })
})
