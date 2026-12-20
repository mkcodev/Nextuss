// Capturas de la línea de tiempo compacta de Hoy (issue #208) a 375, compacta y expandida.
// Uso: node docs/design/rediseno-v2/fase-3/capturar-timeline.mjs <url-base> <puerto-cdp> <carpeta> <claro|oscuro>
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
  await p.goto(base + '/')
  await sleep(1800)
  for (let i = 0; i < 4 && (await p.eval(`!!document.querySelector('[role=dialog]')`)); i++) { await p.key('Escape'); await sleep(350) }
  await p.eval(`document.querySelector('[aria-controls]')?.scrollIntoView({ block: 'start' })`)
  await sleep(500)
  writeFileSync(join(dir, `timeline-compacta-${tema}.png`), await p.shot())
  const alturaCompacta = await p.eval(`document.getElementById(document.querySelector('[aria-controls]').getAttribute('aria-controls')).offsetHeight`)
  await clickText('Ver día completo')
  await sleep(400)
  await p.eval(`document.querySelector('[aria-controls]')?.scrollIntoView({ block: 'start' })`)
  writeFileSync(join(dir, `timeline-expandida-${tema}.png`), await p.shot())
  const alturaExpandida = await p.eval(`document.getElementById(document.querySelector('[aria-controls]').getAttribute('aria-controls')).offsetHeight`)
  console.log(JSON.stringify({ alturaCompacta, alturaExpandida, scrollH: await p.eval(`document.documentElement.scrollWidth > document.documentElement.clientWidth`), errores: p.errors }))
} finally {
  p.close()
}
