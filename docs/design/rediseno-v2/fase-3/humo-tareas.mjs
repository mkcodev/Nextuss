// Humo de /tareas (fase 3.1, issue #203): la misma secuencia sobre dos servidores (base y rama) y
// guarda el HTML de <main> de cada paso, para comprobar que una división de código no cambia nada.
// Uso: node docs/design/rediseno-v2/fase-3/humo-tareas.mjs <url-base> <puerto-cdp> <salida.json>
// Solo datos de demo. Si Chrome no está en la ruta por defecto, define CHROME.
import { rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, sleep } from '../ronda-2/cdp.mjs'

const [base, port, salida] = process.argv.slice(2)
rmSync(join(tmpdir(), `nx-r2-${port}`), { recursive: true, force: true })
const p = await launch({ port: Number(port) })
const clickText = (t) =>
  p.eval(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim().includes(${JSON.stringify(t)}) && !e.disabled); if (!b) return false; b.click(); return true })()`)
const main = () => p.eval(`(document.querySelector('main') ?? document.body).outerHTML`)
const out = {}
const snap = async (n) => {
  await sleep(500)
  out[n] = await main()
}

try {
  await p.viewport(1440, 900)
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
  await sleep(4000) // que caduquen los avisos

  out.filas = await p.eval(`document.querySelectorAll('tbody tr').length`)
  out.vistas = await p.eval(`[...document.querySelectorAll('[role=group][aria-label=Vistas] > div > button:first-child')].map(b => b.textContent)`)
  await snap('inicial')

  // Selección: clic en la fila 1 y Mayús+clic en la 4.
  const checks = `[...document.querySelectorAll('tbody input[type=checkbox]')]`
  await p.eval(`${checks}[0].click()`)
  await p.eval(`${checks}[3].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: true }))`)
  await snap('seleccion-shift')
  out.seleccionadas = await p.eval(`document.querySelector('[aria-label="Acciones en bloque"]')?.textContent.slice(0, 40) ?? null`)

  await p.key('Escape')
  await snap('esc')
  out.tras_esc = await p.eval(`!!document.querySelector('[aria-label="Acciones en bloque"]')`)

  await clickText('Filtros y columnas')
  await snap('filtros')
  await clickText('Backlog') // filtro de estado -> borrador
  await snap('borrador')
  out.borrador = await p.eval(`!!document.querySelector('[role=status]')`)
  await clickText('Restablecer')
  await snap('restablecido')

  await clickText('Ordenar') // puede no existir; solo humo
  await p.eval(`[...document.querySelectorAll('thead button')].find(b => b.textContent.includes('Título'))?.click()`)
  await snap('orden-titulo')

  await p.key('j'); await p.key('j'); await p.key('k')
  await snap('jjk')
  out.activa = await p.eval(`[...document.querySelectorAll('tbody tr')].findIndex(r => r.hasAttribute('data-active'))`)

  await clickText('Mostrar') // «Mostrar N más» si existe
  await snap('mostrar-mas')

  await clickText('Nueva vista')
  await snap('nueva-vista')
  out.vistas2 = await p.eval(`[...document.querySelectorAll('[role=group][aria-label=Vistas] > div > button:first-child')].map(b => b.textContent)`)

  // Borrar la vista nueva (confirmar) -> vuelve a la primera.
  await p.eval(`document.querySelector('[aria-label="Eliminar la vista Nueva vista"]')?.click()`)
  await sleep(300)
  await p.eval(`document.querySelector('[aria-label="Confirmar eliminar la vista Nueva vista"]')?.click()`)
  await snap('vista-borrada')
  out.vistas3 = await p.eval(`[...document.querySelectorAll('[role=group][aria-label=Vistas] > div > button:first-child')].map(b => b.textContent)`)

  out.errores = p.errors ?? null
} finally {
  writeFileSync(salida, JSON.stringify(out, null, 1))
  console.log(Object.fromEntries(Object.entries(out).filter(([, v]) => typeof v !== 'string' || v.length < 80)))
  process.exit(0)
}
