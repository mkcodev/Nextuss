// Humo de las piezas de planificación de Hoy (issue #213): teclado en bloques, check, arrastre y 375 sin scroll.
// Uso: node docs/design/rediseno-v2/fase-4/humo-hoy.mjs <url-base> <puerto-cdp>
// Solo datos de demo. Define CHROME si Chrome no está en la ruta por defecto.
import { mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, sleep } from '../ronda-2/cdp.mjs'
import { crearBloque, enter } from './demo.mjs'

const [base, port] = process.argv.slice(2)
rmSync(join(tmpdir(), `nx-r2-${port}`), { recursive: true, force: true })
mkdirSync(tmpdir(), { recursive: true })
const p = await launch({ port: Number(port) })
const res = {}
const clickText = (t) =>
  p.eval(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim().includes(${JSON.stringify(t)}) && !e.disabled); if (!b) return false; b.click(); return true })()`)
const cerrar = async () => {
  for (let i = 0; i < 4 && (await p.eval(`!!document.querySelector('[role=dialog]')`)); i++) { await p.key('Escape'); await sleep(350) }
}
const BLOQUE = `button[aria-label*="–"]:not([role]):not([aria-label^="Empezar"])`
try {
  await p.viewport(1440, 900)
  await p.goto(base + '/ajustes')
  await sleep(1800)
  await clickText('Saltar la bienvenida')
  await sleep(800)
  await cerrar()
  if (await clickText('Generar 6 meses de ejemplo')) {
    await sleep(400)
    await clickText('Confirmar')
    await sleep(3000)
  }
  await p.goto(base + '/')
  await sleep(1800)
  await cerrar()
  await crearBloque(p, 'Bloque demo')
  await cerrar()
  res.bloques = await p.eval(`document.querySelectorAll('${BLOQUE}').length`)
  // 1. Teclado: foco al bloque, Enter abre la ficha, Escape devuelve el foco al bloque.
  await p.eval(`document.querySelector('${BLOQUE}')?.focus()`)
  await enter(p)
  await sleep(500)
  res.fichaAbiertaConEnter = await p.eval(`!!document.querySelector('[role=dialog]')`)
  await p.key('Escape')
  await sleep(500)
  res.focoVuelveAlBloque = await p.eval(`document.activeElement?.matches('${BLOQUE}')`)
  // 1b. Arrastrar el bloque 60 px hacia abajo lo mueve (+60 min) y no abre la ficha.
  const antes = await p.eval(`document.querySelector('${BLOQUE}')?.getAttribute('aria-label')`)
  const r = await p.eval(`(() => { const b = document.querySelector('${BLOQUE}').getBoundingClientRect(); return [b.left + b.width * 0.6, b.top + 8] })()`)
  const mouse = (type, x, y) => p.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
  await p.move(r[0], r[1])
  await mouse('mousePressed', r[0], r[1])
  for (let i = 1; i <= 6; i++) { await p.move(r[0], r[1] + i * 10); await sleep(40) }
  await mouse('mouseReleased', r[0], r[1] + 60)
  await sleep(900)
  res.arrastre = { antes, despues: await p.eval(`document.querySelector('${BLOQUE}')?.getAttribute('aria-label')`), fichaAbierta: await p.eval(`!!document.querySelector('[role=dialog]')`) }
  await cerrar()
  // 2. Check: tamaño de toque mínimo (el área real incluye el ::after).
  res.checkVisiblePx = await p.eval(`(() => { const c = document.querySelector('[role=checkbox]'); return c ? Math.round(c.getBoundingClientRect().width) : null })()`)
  // 3. Bandeja: una sola parada de Tab por fila.
  res.filasBandeja = await p.eval(`document.querySelectorAll('div[draggable="true"][tabindex]').length`)
  // 4. 375 sin scroll horizontal.
  await p.viewport(375, 800)
  await p.goto(base + '/')
  await sleep(1800)
  await cerrar()
  res.scrollHorizontal375 = await p.eval(`document.documentElement.scrollWidth > document.documentElement.clientWidth`)
  res.errores = p.errors
  console.log(JSON.stringify(res, null, 2))
} finally {
  p.close()
}
