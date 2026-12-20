// Humo de Hábitos (issue #218): Subir/Bajar, zonas de toque, filete de color, celebración y 375 sin scroll.
// Uso: node docs/design/rediseno-v2/fase-5/humo-habitos.mjs <url-base> <puerto-cdp>
// Solo datos de demo. Define CHROME si Chrome no está en la ruta por defecto.
import { mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launch, sleep } from '../ronda-2/cdp.mjs'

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
// Nombres de los hábitos en el orden en que salen (el botón del icono lleva «Editar hábito <nombre>»).
const ORDEN = `[...document.querySelectorAll('button[aria-label^="Editar hábito "]')].map(b => b.getAttribute('aria-label').slice(14))`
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
  await p.goto(base + '/habitos')
  await sleep(1800)
  await cerrar()
  // Subir/Bajar: mueve una posición con un solo clic y el primero no puede subir.
  res.ordenAntes = await p.eval(ORDEN)
  res.primeroSubirDesactivado = await p.eval(`document.querySelector('button[aria-label^="Subir "]').disabled`)
  const primero = res.ordenAntes[0]
  await p.eval(`document.querySelector('button[aria-label=${JSON.stringify('Bajar ' + primero)}]').click()`)
  await sleep(700)
  res.ordenDespues = await p.eval(ORDEN)
  res.bajaUnaPosicion = res.ordenDespues[1] === primero
  // Filete de color y tile neutro: ninguna tarjeta usa el color del hábito como fondo.
  res.fileteConColor = await p.eval(`[...document.querySelectorAll('button[aria-label^="Editar hábito "]')].every(b => { const f = b.parentElement.querySelector(':scope > span[aria-hidden="true"]'); return !!f && !!f.style.backgroundColor })`)
  res.tileSinColorDeFondo = await p.eval(`[...document.querySelectorAll('button[aria-label^="Editar hábito "]')].every(b => !b.getAttribute('style'))`)
  // Celebración: al marcar un hábito binario pendiente aparece el destello en su tarjeta.
  const marcado = await p.eval(`(() => { const b = [...document.querySelectorAll('button[aria-label="Marcar completado"]')].find(x => x.getAttribute('aria-pressed') === 'false'); if (!b) return false; b.click(); return true })()`)
  await sleep(200)
  res.marcaHabito = marcado
  res.celebra = await p.eval(`!!document.querySelector('[data-celebration]')`)
  await sleep(1200)
  // Deshacer desde el aviso no celebra.
  await clickText('Deshacer')
  await sleep(300)
  res.deshacerNoCelebra = await p.eval(`!document.querySelector('[data-celebration]')`)
  // Con reduced-motion sigue celebrando, pero solo con fundido (sin barrido).
  await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await p.goto(base + '/habitos')
  await sleep(1500)
  await p.eval(`(() => { const b = [...document.querySelectorAll('button[aria-label="Marcar completado"]')].find(x => x.getAttribute('aria-pressed') === 'false'); b?.click() })()`)
  await sleep(120)
  res.reducedSinBarrido = await p.eval(`!!document.querySelector('[data-celebration]') && !document.querySelector('[data-celebration-sweep]')`)
  await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  // 375: zonas de toque de 44 px y sin scroll horizontal.
  await p.viewport(375, 800)
  await p.goto(base + '/habitos')
  await sleep(1800)
  await cerrar()
  res.scroll375 = await p.eval(`document.documentElement.scrollWidth > document.documentElement.clientWidth`)
  res.toque375 = await p.eval(`(() => {
    const medida = (el) => {
      const r = el.getBoundingClientRect(); const a = getComputedStyle(el, '::after')
      const extra = a.position === 'absolute' && a.display !== 'none' ? Math.abs(parseFloat(a.top)) * 2 : 0
      return Math.round(Math.min(r.width, r.height) + extra)
    }
    const sel = ['button[aria-label^="Editar hábito "]', 'button[aria-label="Marcar completado"]', 'button[aria-label="Sumar"]', 'button[aria-label^="Subir "]', 'button[aria-label^="Bajar "]']
    return Object.fromEntries(sel.map(s => { const e = document.querySelector(s); return [s, e ? medida(e) : null] }))
  })()`)
  res.errores = p.errors
  console.log(JSON.stringify(res, null, 2))
} finally {
  p.close()
}
