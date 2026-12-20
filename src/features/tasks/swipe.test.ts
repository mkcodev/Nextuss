import { describe, expect, it } from 'vitest'
import { shouldCompleteSwipe } from './swipe'

describe('shouldCompleteSwipe', () => {
  it('completa pasada la mitad del ancho', () => expect(shouldCompleteSwipe(180, 0, 340)).toBe(true))
  it('no completa por debajo de la mitad y lento', () => expect(shouldCompleteSwipe(100, 100, 340)).toBe(false))
  it('completa con velocidad alta y algo de recorrido', () => expect(shouldCompleteSwipe(60, 800, 340)).toBe(true))
  it('ignora un roce rápido casi sin recorrido', () => expect(shouldCompleteSwipe(8, 900, 340)).toBe(false))
  it('nunca completa hacia la izquierda', () => expect(shouldCompleteSwipe(-250, -900, 340)).toBe(false))
})
