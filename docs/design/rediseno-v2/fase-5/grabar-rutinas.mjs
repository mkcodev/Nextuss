// GIF del reproductor de rutinas (issue #224): dos cambios de paso y la pantalla final, normal y con
// reduced-motion. Guarda fotogramas PNG; se montan con ffmpeg (ver PR). Solo datos de demo.
// Uso: node docs/design/rediseno-v2/fase-5/grabar-rutinas.mjs <url-base> <puerto-cdp> <carpeta> <normal|reducido>
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, sleep } from '../ronda-2/cdp.mjs'

const [base, port, dir, modo = 'normal'] = process.argv.slice(2)
rmSync(join(tmpdir(), `nx-r2-${port}`), { recursive: true, force: true })
mkdirSync(dir, { recursive: true })
const p = await launch({ port: Number(port) })
const clickText = (t) =>
  p.eval(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim().includes(${JSON.stringify(t)}) && !e.disabled); if (!b) return false; b.click(); return true })()`)
const cerrar = async () => {
  for (let i = 0; i < 4 && (await p.eval(`!!document.querySelector('[role=dialog]')`)); i++) { await p.key('Escape'); await sleep(350) }
}
let n = 0
const grabar = async (cuantos) => {
  for (let i = 0; i < cuantos; i++) writeFileSync(join(dir, `f${String(n++).padStart(3, '0')}.png`), await p.shot())
}
try {
  await p.viewport(375, 800)
  await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: modo === 'reducido' ? 'reduce' : 'no-preference' }] })
  await p.goto(base + '/ajustes')
  await sleep(1800)
  await clickText('Saltar la bienvenida')
  await sleep(800)
  await cerrar()
  await p.goto(base + '/rutinas')
  await sleep(1500)
  await clickText('Desde plantilla')
  await sleep(900)
  await cerrar()
  await grabar(2)
  await clickText('Empezar')
  await grabar(10)
  await sleep(600)
  await clickText('Hecho')
  await grabar(10)
  await sleep(600)
  for (let i = 0; i < 3; i++) { await clickText('Saltar'); await sleep(400) }
  await grabar(3)
  await clickText('Saltar')
  await grabar(12)
  console.log(JSON.stringify({ fotogramas: n, errores: p.errors }))
} finally {
  p.close()
}
