// Capturas de Objetivos en Línea (issue #220): pestaña Objetivos de /planificacion, 1440 y 375, claro u oscuro.
// Uso: node docs/design/rediseno-v2/fase-5/capturar-objetivos.mjs <url-base> <puerto-cdp> <carpeta> <claro|oscuro>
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
const cerrar = async () => {
  for (let i = 0; i < 4 && (await p.eval(`!!document.querySelector('[role=dialog]')`)); i++) { await p.key('Escape'); await sleep(350) }
}
try {
  await p.viewport(1440, 900)
  await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: tema === 'oscuro' ? 'dark' : 'light' }] })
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
  for (const [ancho, alto] of [[1440, 900], [375, 800]]) {
    await p.viewport(ancho, alto)
    await p.goto(base + '/planificacion?tab=objetivos')
    await sleep(1800)
    await cerrar()
    await p.eval(`window.scrollTo(0, 0); document.querySelector('main')?.scrollTo?.(0, 0)`)
    await sleep(400)
    writeFileSync(join(dir, `objetivos-${ancho}-${tema}.png`), await p.shot())
  }
  console.log(JSON.stringify({ errores: p.errors }))
} finally {
  p.close()
}
