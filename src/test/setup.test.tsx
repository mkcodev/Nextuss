// @vitest-environment happy-dom
import { expect, it } from 'vitest'
import { render } from '@testing-library/react'

// Protege el `cleanup` de `setup.ts`. Los dos tests van en orden: el segundo mira lo que dejó el primero.
it('monta un árbol', () => {
  render(<span>montado</span>)
  expect(document.body.textContent).toBe('montado')
})

it('el árbol del test anterior ya está desmontado', () => {
  expect(document.body.innerHTML).toBe('')
})
