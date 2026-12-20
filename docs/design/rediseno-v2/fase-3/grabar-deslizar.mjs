// GIF del gesto de deslizar para completar (fase 3.5, issue #203) a 375 con táctil.
// Uso: node docs/design/rediseno-v2/fase-3/grabar-deslizar.mjs <url-base> <puerto-cdp> <carpeta> <claro|oscuro> <normal|reducido>
// Deja PNG de la fila a medio deslizar y el GIF (requiere ffmpeg). Solo datos de demo.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, sleep } from '../ronda-2/cdp.mjs'

const [base, port, dir, tema = 'claro', mov = 'normal'] = process.argv.slice(2)
const nombre = `deslizar-${tema}-${mov}`
const frames = join(tmpdir(), `nx-frames-${port}`)
rmSync(join(tmpdir(), `nx-r2-${port}`), { recursive: true, force: true })
rmSync(frames, { recursive: true, force: true })
mkdirSync(frames, { recursive: true })
mkdirSync(dir, { recursive: true })
const p = await launch({ port: Number(port) })
const clickText = (t) =>
  p.eval(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim().includes(${JSON.stringify(t)}) && !e.disabled); if (!b) return false; b.click(); return true })()`)
const touch = (type, x, y) =>
  p.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] })
let n = 0
const frame = async () => writeFileSync(join(frames, `f${String(n++).padStart(3, '0')}.png`), await p.shot())
try {
  await p.viewport(375, 800)
  await p.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  // El tema por defecto es «sistema»: se emula la preferencia del navegador.
  await p.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'prefers-color-scheme', value: tema === 'oscuro' ? 'dark' : 'light' },
      { name: 'prefers-reduced-motion', value: mov === 'reducido' ? 'reduce' : 'no-preference' },
    ],
  })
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
  // Quita los avisos previos (copia de seguridad) para que el cuadro sea limpio.
  await sleep(500)
  while (await p.eval(`!!document.querySelector('[aria-label="Cerrar aviso"], [aria-label="Descartar"]')`)) {
    await p.eval(`document.querySelector('[aria-label="Cerrar aviso"], [aria-label="Descartar"]').click()`)
    await sleep(150)
  }
  const box = await p.eval(`(() => { const b = document.querySelector('ul li [style*="touch-action"]').getBoundingClientRect(); return { x: b.left, y: b.top + b.height / 2, w: b.width } })()`)
  await frame()
  const x0 = box.x + 40
  await touch('touchStart', x0, box.y)
  const steps = 14
  let x = x0
  for (let i = 1; i <= steps; i++) {
    x = x0 + (box.w * 0.7 * i) / steps
    await touch('touchMove', x, box.y)
    await sleep(20)
    await frame()
    if (i === 6) writeFileSync(join(dir, `${nombre}.png`), await p.shot())
  }
  await touch('touchEnd', x, box.y)
  for (let i = 0; i < 14; i++) { await sleep(40); await frame() }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12', '-i', join(frames, 'f%03d.png'), '-vf', 'scale=300:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse', join(dir, `${nombre}.gif`)])
  console.log(nombre, 'frames', n, 'errores', JSON.stringify(p.errors))
} finally {
  p.close()
}
