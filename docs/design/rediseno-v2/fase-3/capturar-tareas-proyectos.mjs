// Capturas de Tareas, Proyectos y detalle de proyecto (fase 3.2+3.4, issue #203), en claro y oscuro,
// a 1440 y 375. Solo datos de demo: el repo es público.
// Uso: node docs/design/rediseno-v2/fase-3/capturar-tareas-proyectos.mjs <carpeta-salida> <url-base> <puerto-cdp>
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, sleep } from '../ronda-2/cdp.mjs'

const [out, base = 'http://localhost:4173', port = '9362'] = process.argv.slice(2)
rmSync(join(tmpdir(), `nx-r2-${port}`), { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const p = await launch({ port: Number(port) })
const clickText = (t) =>
  p.eval(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim().includes(${JSON.stringify(t)}) && !e.disabled); if (!b) return false; b.click(); return true })()`)
const cerrar = async () => {
  for (let i = 0; i < 4 && (await p.eval(`!!document.querySelector('[role=dialog]')`)); i++) { await p.key('Escape'); await sleep(350) }
}
const ir = async (ruta) => {
  await p.goto(base + ruta)
  await sleep(1500)
  await cerrar()
  await sleep(4500) // que caduquen los avisos
}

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
  await ir('/proyectos')
  const href = await p.eval(`document.querySelector('a[href^="/proyectos/"]')?.getAttribute('href')`)
  for (const tema of ['light', 'dark']) {
    await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: tema }] })
    const t = tema === 'light' ? 'claro' : 'oscuro'
    for (const [w, h] of [[1440, 900], [375, 812]]) {
      await p.viewport(w, h, w < 768)
      for (const [nombre, ruta] of [['tareas', '/tareas'], ['proyectos', '/proyectos'], ['proyecto', href]]) {
        if (!ruta) continue
        await ir(ruta)
        writeFileSync(join(out, `${nombre}-${t}-${w}.png`), await p.shot(false))
        console.log('·', `${nombre}-${t}-${w}`)
      }
    }
  }
  console.log('errores de consola:', p.errors?.length ?? 'n/d')
} finally {
  await p.close?.()
}
