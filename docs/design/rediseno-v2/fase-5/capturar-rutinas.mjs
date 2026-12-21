// Capturas y humo de Rutinas (issue #224): lista, formulario y reproductor, 1440 y 375, claro u oscuro.
// Uso: node docs/design/rediseno-v2/fase-5/capturar-rutinas.mjs <url-base> <puerto-cdp> <carpeta> <claro|oscuro>
// Solo datos de demo. Define CHROME si Chrome no está en la ruta por defecto.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, sleep } from '../ronda-2/cdp.mjs'

const [base, port, dir, tema = 'claro'] = process.argv.slice(2)
rmSync(join(tmpdir(), `nx-r2-${port}`), { recursive: true, force: true })
mkdirSync(dir, { recursive: true })
const p = await launch({ port: Number(port) })
const res = { toque: {}, scroll: {} }
const click = (sel) => p.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e?.click(); return !!e })()`)
const clickText = (t) =>
  p.eval(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim().includes(${JSON.stringify(t)}) && !e.disabled); if (!b) return false; b.click(); return true })()`)
const cerrar = async () => {
  for (let i = 0; i < 4 && (await p.eval(`!!document.querySelector('[role=dialog]')`)); i++) { await p.key('Escape'); await sleep(350) }
}
// Scroll horizontal y botones por debajo de 44 px dentro de la raíz dada.
const medir = (nombre, raiz) =>
  p.eval(`(() => {
    const root = document.querySelector(${JSON.stringify(raiz)})
    const chicos = [...root.querySelectorAll('button, select, input:not([type=radio])')].map(e => [e, e.getBoundingClientRect()])
      .filter(([, r]) => r.width && r.height < 44).map(([e, r]) => (e.getAttribute('aria-label') || e.textContent.trim()).slice(0, 30) + ' ' + Math.round(r.height))
    return { scroll: Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, root.scrollWidth - root.clientWidth), chicos }
  })()`).then((m) => { res.scroll[nombre] = m.scroll; res.toque[nombre] = m.chicos })
const foto = async (nombre, ancho) => writeFileSync(join(dir, `rutinas-${nombre}-${ancho}-${tema}.png`), await p.shot())
try {
  await p.viewport(1440, 900)
  await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: tema === 'oscuro' ? 'dark' : 'light' }] })
  await p.goto(base + '/ajustes')
  await sleep(1800)
  await clickText('Saltar la bienvenida')
  await sleep(800)
  await cerrar()
  await p.goto(base + '/rutinas')
  await sleep(1500)
  for (let i = 0; i < 2; i++) {
    await clickText('Desde plantilla')
    await sleep(900)
    await cerrar()
  }
  for (const [ancho, alto] of [[1440, 900], [375, 800]]) {
    await p.viewport(ancho, alto)
    await p.goto(base + '/rutinas')
    await sleep(1500)
    await cerrar()
    await foto('lista', ancho)
    if (ancho === 375) await medir('lista', 'main')
    await click('button[aria-label^="Editar "]')
    await sleep(700)
    await foto('formulario', ancho)
    if (ancho === 375) await medir('formulario', '[role=dialog]')
    await cerrar()
    await clickText('Empezar') || await clickText('Continuar')
    await sleep(1000)
    await foto('reproductor', ancho)
    if (ancho === 375) await medir('reproductor', '[role=dialog]')
    await p.key('v')
    await sleep(600)
    await foto('linea', ancho)
    await p.key('v')
    await sleep(400)
    for (let i = 0; i < 12 && !(await p.eval(`!!document.querySelector('[role=dialog]')?.textContent.includes('Completada')`)); i++) {
      await clickText('Saltar')
      await sleep(350)
    }
    await sleep(500)
    await foto('final', ancho)
    await clickText('Cerrar')
    await sleep(500)
  }
  console.log(JSON.stringify({ ...res, errores: p.errors }, null, 1))
} finally {
  p.close()
}
