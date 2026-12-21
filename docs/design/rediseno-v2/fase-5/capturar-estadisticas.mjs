// Capturas y humo de Estadísticas en Línea (issue #222): las cinco pestañas, 1440 y 375, claro u oscuro.
// Imprime el desborde horizontal de cada pestaña y comprueba el teclado del mapa de calor.
// Uso: node docs/design/rediseno-v2/fase-5/capturar-estadisticas.mjs <url-base> <puerto-cdp> <carpeta> <claro|oscuro>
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
  const desborde = {}
  for (const [ancho, alto] of [[1440, 900], [375, 800]]) {
    await p.viewport(ancho, alto)
    for (const tab of ['resumen', 'habitos', 'tiempo', 'insights', 'informes']) {
      await p.goto(`${base}/estadisticas?tab=${tab}`)
      await sleep(2000)
      await cerrar()
      if (tab === 'habitos') {
        await p.eval(`document.querySelector('tbody button[aria-expanded]')?.click()`)
        await sleep(1200)
      }
      desborde[`${tab}-${ancho}`] = await p.eval(
        `(() => { const m = document.querySelector('main'); return Math.max(document.documentElement.scrollWidth - innerWidth, m.scrollWidth - m.clientWidth) })()`,
      )
      writeFileSync(join(dir, `estadisticas-${tab}-${ancho}-${tema}.png`), await p.shot())
    }
  }
  await p.viewport(1440, 900)
  await p.goto(base + '/estadisticas')
  await sleep(2000)
  await p.eval(`document.querySelector('[aria-label^="Actividad por día"] button[tabindex="0"]').focus()`)
  const antes = await p.eval(`document.activeElement.getAttribute('aria-label')`)
  await p.key('ArrowLeft')
  await sleep(200)
  const despues = await p.eval(`document.activeElement.getAttribute('aria-label')`)
  console.log(JSON.stringify({ desborde, teclado: { antes, despues } }))
  console.log(JSON.stringify({ errores: p.errors }))
} finally {
  p.close()
}
