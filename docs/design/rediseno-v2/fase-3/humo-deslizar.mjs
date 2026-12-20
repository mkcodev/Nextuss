// Humo de deslizar para completar (fase 3.5, issue #203): en 375 con táctil, un deslizamiento corto
// devuelve la fila, uno largo completa y sale el aviso con «Deshacer», y deshacer reabre la tarea.
// Uso: node docs/design/rediseno-v2/fase-3/humo-deslizar.mjs <url-base> <puerto-cdp> [carpeta-capturas]
// Solo datos de demo. Define CHROME si Chrome no está en la ruta por defecto.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, sleep } from '../ronda-2/cdp.mjs'

const [base, port, dir] = process.argv.slice(2)
rmSync(join(tmpdir(), `nx-r2-${port}`), { recursive: true, force: true })
if (dir) mkdirSync(dir, { recursive: true })
const p = await launch({ port: Number(port) })
const clickText = (t) =>
  p.eval(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim().includes(${JSON.stringify(t)}) && !e.disabled); if (!b) return false; b.click(); return true })()`)
const touch = (type, x, y) =>
  p.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] })
const rowBox = () =>
  p.eval(`(() => { const r = document.querySelector('ul li [style*="touch-action"]'); if (!r) return null; const b = r.getBoundingClientRect(); return { x: b.left, y: b.top + b.height / 2, w: b.width, t: r.style.transform, title: r.querySelector('button:not([role=checkbox])[class*=flex-1]')?.textContent } })()`)
async function swipe(box, ratio, steps = 12) {
  const x0 = box.x + 40
  await touch('touchStart', x0, box.y)
  for (let i = 1; i <= steps; i++) {
    await touch('touchMove', x0 + (box.w * ratio * i) / steps, box.y)
    await sleep(16)
  }
  return x0 + box.w * ratio
}
const out = {}
try {
  await p.viewport(375, 800)
  await p.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await p.goto(base + '/ajustes')
  await sleep(1800)
  await clickText('Saltar la bienvenida')
  await sleep(800)
  for (let i = 0; i < 4 && (await p.eval(`!!document.querySelector('[role=dialog]')`)); i++) { await p.key('Escape'); await sleep(350) }
  if (await clickText('Generar 6 meses de ejemplo')) {
    await sleep(400)
    await clickText('Confirmar')
    await sleep(3000)
  }
  await p.goto(base + '/tareas')
  await sleep(1500)
  for (let i = 0; i < 4 && (await p.eval(`!!document.querySelector('[role=dialog]')`)); i++) { await p.key('Escape'); await sleep(350) }
  await sleep(4000)

  out.coarse = await p.eval(`matchMedia('(pointer: coarse)').matches`)
  out.lista = await p.eval(`!!document.querySelector('ul li [style*="touch-action"]') && !document.querySelector('table')`)
  out.scrollH = await p.eval(`document.documentElement.scrollWidth > document.documentElement.clientWidth`)
  let box = await rowBox()
  out.titulo = box?.title

  // 1) Corto: vuelve a su sitio y no completa.
  let end = await swipe(box, 0.25)
  if (dir) writeFileSync(join(dir, 'deslizar-medio.png'), await p.shot())
  await touch('touchEnd', end, box.y)
  await sleep(700)
  out.cortoTransform = (await rowBox()).t
  out.cortoCompleta = await p.eval(`!!document.querySelector('[role=status],[role=alert]')?.textContent.includes('completada')`)

  // 2) Largo: completa y sale el aviso con Deshacer.
  end = await swipe(box, 0.7)
  await touch('touchEnd', end, box.y)
  await sleep(900)
  out.largoAviso = await p.eval(`!![...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Deshacer')`)
  out.checkTrasLargo = await p.eval(`!!document.querySelector('ul li button[role=checkbox][aria-label^="Reabrir"]')`)
  if (dir) writeFileSync(join(dir, 'deslizar-completada.png'), await p.shot())

  // 3) Deshacer reabre.
  await clickText('Deshacer')
  await sleep(900)
  out.deshechoReabre = await p.eval(`!document.querySelector('ul li button[role=checkbox][aria-label^="Reabrir"]')`)
  out.errores = p.errors
} finally {
  console.log(JSON.stringify(out, null, 2))
  p.close()
}
