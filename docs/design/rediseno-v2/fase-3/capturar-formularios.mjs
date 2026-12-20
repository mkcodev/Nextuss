// Capturas de los formularios de tarea (fase 3.3, issue #203): tarea rápida, formulario nuevo con «Más
// opciones» y repetición abiertos, edición y registrar tiempo. Claro y oscuro, a 1440 y 375.
// Solo datos de demo: el repo es público.
// Uso: node docs/design/rediseno-v2/fase-3/capturar-formularios.mjs <carpeta-salida> <url-base> <puerto-cdp>
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, sleep } from '../ronda-2/cdp.mjs'

const [out, base = 'http://localhost:4173', port = '9363'] = process.argv.slice(2)
rmSync(join(tmpdir(), `nx-r2-${port}`), { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const p = await launch({ port: Number(port) })
const clickText = (t, sel = 'button') =>
  p.eval(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(sel)})].find(e => e.textContent.trim().includes(${JSON.stringify(t)}) && !e.disabled); if (!b) return false; b.click(); return true })()`)
const cerrar = async () => {
  for (let i = 0; i < 4 && (await p.eval(`!!document.querySelector('[role=dialog]')`)); i++) { await p.key('Escape'); await sleep(350) }
}
const guardar = async (nombre) => {
  await sleep(700)
  writeFileSync(join(out, `${nombre}.png`), await p.shot(false))
  console.log('·', nombre)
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
  for (const tema of ['light', 'dark']) {
    await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: tema }] })
    const t = tema === 'light' ? 'claro' : 'oscuro'
    for (const [w, h] of [[1440, 900], [375, 812]]) {
      await p.viewport(w, h)
      await p.goto(base + '/tareas')
      await sleep(1500)
      await cerrar()
      await sleep(4500)
      // Tarea rápida (atajo n)
      await p.key('n')
      await sleep(500)
      await p.type('Preparar demo mañana 10:00 !2 45m #trabajo')
      await guardar(`rapida-${t}-${w}`)
      // Formulario completo (Tab), con «Más opciones» y repetición
      await p.key('Tab')
      await sleep(500)
      await clickText('Más opciones')
      await sleep(300)
      await p.eval(`document.querySelector('[aria-label="Repetir tarea"]')?.click()`)
      await sleep(300)
      await clickText('Semanas', '[role=radio],button')
      await guardar(`nueva-mas-${t}-${w}`)
      await cerrar()
      // Edición de una tarea existente
      await p.eval(`document.querySelector('table button[class*="truncate"], [data-task-id] button')?.click()`)
      await sleep(600)
      if (await p.eval(`!!document.querySelector('[role=dialog]')`)) await guardar(`editar-${t}-${w}`)
      await cerrar()
    }
  }
  console.log('errores de consola:', p.errors?.length ?? 'n/d')
} finally {
  await p.close?.()
}
