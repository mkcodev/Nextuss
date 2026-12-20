// Humo de la página de Planificación (issue #215): teclado en Semana y Mes, arrastre, tira móvil y 375 sin scroll.
// Uso: node docs/design/rediseno-v2/fase-4/humo-planificacion.mjs <url-base> <puerto-cdp>
// Solo datos de demo. Define CHROME si Chrome no está en la ruta por defecto.
import { mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, sleep } from '../ronda-2/cdp.mjs'
import { enter } from './demo.mjs'

const [base, port] = process.argv.slice(2)
rmSync(join(tmpdir(), `nx-r2-${port}`), { recursive: true, force: true })
mkdirSync(tmpdir(), { recursive: true })
const p = await launch({ port: Number(port) })
const res = {}
const clickText = (t) =>
  p.eval(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim().includes(${JSON.stringify(t)}) && !e.disabled); if (!b) return false; b.click(); return true })()`)
const cerrar = async () => {
  for (let i = 0; i < 4 && (await p.eval(`!!document.querySelector('[role=dialog]')`)); i++) { await p.key('Escape'); await sleep(350) }
}
const BLOQUE = `button[aria-label*="–"]:not([role]):not([aria-label^="Empezar"])`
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
  // Semana, escritorio: botones de navegación con nombre, Enter en un bloque abre la ficha y el foco vuelve.
  await p.goto(base + '/planificacion')
  await sleep(1800)
  await cerrar()
  res.navConNombre = await p.eval(`['Semana anterior','Semana siguiente'].every(n => !!document.querySelector('button[aria-label="' + n + '"]'))`)
  res.bloquesSemana = await p.eval(`document.querySelectorAll('${BLOQUE}').length`)
  if (res.bloquesSemana > 0) {
    await p.eval(`document.querySelector('${BLOQUE}').focus()`)
    await enter(p)
    await sleep(500)
    res.fichaConEnter = await p.eval(`!!document.querySelector('[role=dialog]')`)
    await p.key('Escape')
    await sleep(500)
    res.focoVuelveAlBloque = await p.eval(`document.activeElement?.matches('${BLOQUE}')`)
  }
  res.sobrecargaConTexto = await p.eval(`[...document.querySelectorAll('svg.lucide-triangle-alert, svg.lucide-alert-triangle')].every(s => s.getAttribute('aria-hidden') === 'true')`)
  // Mes, escritorio: sin controles anidados, el número del día crea con teclado.
  await p.goto(base + '/planificacion?tab=month')
  await sleep(1500)
  res.mesAnidados = await p.eval(`document.querySelectorAll('button button, button a, a button, [role=button]').length`)
  res.mesNavConNombre = await p.eval(`['Mes anterior','Mes siguiente'].every(n => !!document.querySelector('button[aria-label="' + n + '"]'))`)
  await p.eval(`document.querySelector('button[aria-label^="Nueva tarea el"]').focus()`)
  await enter(p)
  await sleep(600)
  res.numeroDiaAbreFicha = await p.eval(`!!document.querySelector('[role=dialog]')`)
  await cerrar()
  // 375: tira de días, una columna, sin scroll horizontal en Semana ni Mes.
  await p.viewport(375, 800)
  await p.goto(base + '/planificacion')
  await sleep(1800)
  await cerrar()
  res.tira = await p.eval(`document.querySelectorAll('[aria-label="Día de la semana"] button').length`)
  const antes = await p.eval(`document.querySelector('[aria-label="Día de la semana"] button[aria-pressed="true"]')?.getAttribute('aria-label')`)
  await p.eval(`document.querySelectorAll('[aria-label="Día de la semana"] button')[(${JSON.stringify(0)})].click()`)
  await sleep(300)
  const despues = await p.eval(`document.querySelector('[aria-label="Día de la semana"] button[aria-pressed="true"]')?.getAttribute('aria-label')`)
  res.tiraCambiaDeDia = { antes, despues }
  res.columnas375 = await p.eval(`document.querySelectorAll('.cursor-cell').length`)
  res.scrollSemana375 = await p.eval(`document.documentElement.scrollWidth > document.documentElement.clientWidth`)
  await p.goto(base + '/planificacion?tab=month')
  await sleep(1500)
  res.scrollMes375 = await p.eval(`document.documentElement.scrollWidth > document.documentElement.clientWidth`)
  res.errores = p.errors
  console.log(JSON.stringify(res, null, 2))
} finally {
  p.close()
}
