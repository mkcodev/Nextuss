// Datos de demo para los scripts de la fase 4: crea un bloque con hora haciendo clic en la línea de tiempo.
import { sleep } from '../ronda-2/cdp.mjs'

export async function crearBloque(p, titulo) {
  await p.eval(`document.querySelector('.cursor-cell').scrollIntoView({ block: 'start' })`)
  await sleep(400)
  await p.click('.cursor-cell')
  await sleep(700)
  await p.type(titulo)
  await p.key('Enter', { ctrl: true })
  await sleep(900)
  return true
}

/** Enter «de verdad» sobre el elemento enfocado: con texto `\r`, Chrome sintetiza el clic de un botón. */
export async function enter(p) {
  const ev = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }
  await p.send('Input.dispatchKeyEvent', { type: 'keyDown', text: '\r', ...ev })
  await p.send('Input.dispatchKeyEvent', { type: 'keyUp', ...ev })
}
