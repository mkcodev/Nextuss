// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { db } from '../../db/schema'
import { createHabit, setHabitLog } from '../../db/repositories/habits'
import { updateSettings } from '../../db/repositories/settings'
import { useCelebrationEnabled } from '../../lib/useCelebrationEnabled'
import { useCelebratedHabit, useHabitCelebrationPlay } from './useCelebratedHabit'

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
})

const HABIT = { name: 'Meditar', icon: 'sparkles', color: '#5058c8', weekdays: [] }

/** Monta el hook y la escucha de la tarjeta; espera a que el ajuste haya cargado (antes vale `false`). */
function mount(habitId: number) {
  const { result } = renderHook(() => ({
    ...useCelebratedHabit(),
    play: useHabitCelebrationPlay(habitId),
    loaded: useCelebrationEnabled(),
  }))
  return result
}

describe('useCelebratedHabit', () => {
  it('celebra al pasar de sin cumplir a cumplido y solo en la tarjeta de ese hábito', async () => {
    const id = await createHabit({ ...HABIT, type: 'binary' })
    const other = await createHabit({ ...HABIT, type: 'binary' })
    const result = mount(id)
    const otherResult = mount(other)
    await waitFor(() => expect(result.current.loaded).toBe(true))
    const before = result.current.play

    await act(() => result.current.log(id, '2026-11-19', 1))
    expect(result.current.play).not.toBe(before)
    expect(result.current.play).not.toBeNull()
    expect(otherResult.current.play).toBeNull()
  })

  it('no celebra al deshacer ni cuando ya estaba cumplido', async () => {
    const id = await createHabit({ ...HABIT, type: 'binary' })
    await setHabitLog(id, '2026-11-19', 1)
    const result = mount(id)
    await waitFor(() => expect(result.current.loaded).toBe(true))
    const before = result.current.play

    await act(() => result.current.log(id, '2026-11-19', 1))
    await act(() => result.current.log(id, '2026-11-19', 0))
    expect(result.current.play).toBe(before)
  })

  it('en cantidad celebra al llegar a la meta, no en cada paso', async () => {
    const id = await createHabit({ ...HABIT, type: 'quantity', targetValue: 3, unit: 'vasos' })
    const result = mount(id)
    await waitFor(() => expect(result.current.loaded).toBe(true))
    const before = result.current.play

    await act(() => result.current.log(id, '2026-11-19', 1))
    await act(() => result.current.log(id, '2026-11-19', 2))
    expect(result.current.play).toBe(before)
    await act(() => result.current.log(id, '2026-11-19', 3))
    expect(result.current.play).not.toBe(before)
  })

  it('con el ajuste apagado registra el hábito pero no celebra', async () => {
    await db.settings.put({ id: 1, theme: 'system', dayStartHour: 7, dayEndHour: 22 })
    await updateSettings({ celebrationEnabled: false })
    const id = await createHabit({ ...HABIT, type: 'binary' })
    const result = mount(id)
    await new Promise((r) => setTimeout(r, 50))
    const before = result.current.play

    await act(() => result.current.log(id, '2026-11-19', 1))
    expect((await db.habitLogs.toArray())[0].completed).toBe(true)
    expect(result.current.play).toBe(before)
  })
})
