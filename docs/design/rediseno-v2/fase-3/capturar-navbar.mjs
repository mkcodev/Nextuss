// Capturas del navbar móvil fijo con blur (issue #210) a 375, arriba y con la página desplazada.
// Uso: node docs/design/rediseno-v2/fase-3/capturar-navbar.mjs <url-base> <puerto-cdp> <carpeta> <claro|oscuro>
// Solo datos de demo. Define CHROME si Chrome no está en la ruta por defecto.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, sleep } from '../ronda-2/cdp.mjs'

const [base, port, dir, tema = 'claro'] = process.argv.slice(2)
rmSync(join(tmpdir(), `nx-r2-${port}`), { recursive: true, force: true })
mkdirSync(dir, { recursive: true })
const p = await launch({ port: Number(port) })
const clickText = (t) =>
  p.eval(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim().includes(${JSON.stringify(t)}) && !e.disabled); if (!b) return false; b.click(); return true })()`)
try {
  await p.viewport(375, 800)
  await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: tema === 'oscuro' ? 'dark' : 'light' }] })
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
  await sleep(1800)
  for (let i = 0; i < 4 && (await p.eval(`!!document.querySelector('[role=dialog]')`)); i++) { await p.key('Escape'); await sleep(350) }
  const medidas = await p.eval(`(() => { const h = document.querySelector('header'); const m = document.getElementById('main-content'); const cs = getComputedStyle(h); return { alto: h.getBoundingClientRect().height, position: cs.position, blur: cs.backdropFilter, fondo: cs.backgroundColor, mainPadTop: getComputedStyle(m).paddingTop, primerHijoTop: m.firstElementChild.getBoundingClientRect().top } })()`)
  writeFileSync(join(dir, `navbar-arriba-${tema}.png`), await p.shot())
  await p.eval(`document.getElementById('main-content').scrollTop = 260`)
  await sleep(300)
  writeFileSync(join(dir, `navbar-scroll-${tema}.png`), await p.shot())
  await p.viewport(1440, 900)
  await sleep(300)
  const escritorio = await p.eval(`(() => { const cs = getComputedStyle(document.querySelector('header')); return { alto: document.querySelector('header').getBoundingClientRect().height, position: cs.position, blur: cs.backdropFilter } })()`)
  console.log(JSON.stringify({ medidas, escritorio, errores: p.errors }))
} finally {
  p.close()
}
