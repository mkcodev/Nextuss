# Rediseño v2 · Fase 4.1: Timeline y piezas de planificación en Hoy

## Contexto
- La fase 3 está cerrada: #207, #209 y #211 están fusionados en `rediseno-v2/integracion` (d6cd0c5). `origin/main` (abe1678) ya está dentro de la integración, así que no hace falta merge.
- La fase 4 es grande: hace falta OK explícito y hay PARADA al abrir el PR. Con este plan el usuario da el arranque de la 4.1.
- Alcance según `docs/design/rediseno-v2/fase-4/PLAN.md`: `Timeline`, `TaskBlock`, `OverdueTasks`, `CapacityBanner`, `NorthStarCallout` y `UnscheduledTray`, más los tres avisos del PR #190.
- Resultado: las piezas de planificación de Hoy pasan a Línea (13 px `text-ui`, filetes de 1 px, color de usuario solo como muestra). Todo se puede usar con teclado y con toque de 44 px.
- Es solo UI: no cambia la lógica, ni el esquema de Dexie, ni el comportamiento de los primitivos.

## Ajustes del usuario (mandan sobre el resto del plan)
1. **Cifras:** racha, estimación y contadores van en Instrument Sans con `tabular-nums`, como se decidió en la fase 2 y en los retos. `font-mono` solo para horas, porque `DESIGN.md:350` lo dice expresamente («Horas, duraciones, contadores, atajos en `kbd` y códigos de prioridad usan `font-mono`»). Se cita la línea en el PR y se señala que los contadores siguen la decisión de la fase 2.
2. **CapacityBanner:** sin `role="alert"`. Se usa un `div` con `role="status"` y las clases de Línea, y no el primitivo `Alert`.
3. **TaskBlock:** el check y el botón de foco quedan por encima del botón estirado (`relative z-10`) y reciben su propio clic. Test: al pulsar el check, la tarea alterna y `openEdit` no se llama.
4. **UnscheduledTray:** una sola parada de Tab por fila, en el botón del título. La fila no lleva `tabIndex`. Alt+flechas funciona porque el `keydown` del botón sube al `onKeyDown` de `rowProps`. Hay un test para eso.
5. **Hecho:** texto tachado y `text-muted`, sin bajar la opacidad del bloque. Se comprueba el contraste 4,5:1 de `text-muted` sobre `surface` en claro y oscuro con un script, y la cifra va al PR.
6. **Check en bloques cortos:** área mínima de 24 px (WCAG 2.5.8). Si no cabe (bloques de 15 min, 20 px de alto), se anota en el PR. Además, la ficha (`TaskForm`) no permite completar hoy. Se añade en modo edición un botón «Marcar como hecha» / «Reabrir» con `toggleTaskDoneWithFeedback`, sin celebración dentro del diálogo, y con su test.

## Git (arranque)
1. `git switch rediseno-v2/integracion` y `git pull --ff-only`: deja la integración igual que el remoto.
2. Issue padre «Rediseño v2 · Fase 4: Planificación con Línea» y sub-issue «4.1 · Timeline y piezas de Hoy» con `gh issue create`.
3. `git switch -c rediseno-v2/fase-4-1-timeline` desde la integración, y `npm ci` con `vite preview` parado.
4. Commits pequeños, uno por pieza. Squash local, `git push -u` y PR hacia la integración con «Parte de #N». PARADA al abrir el PR.
5. Copiar este plan a `docs/design/rediseno-v2/fase-4/PLAN-4.1.md`. El `PLAN.md` de la fase sigue como está.

## Cambios por archivo

### `src/lib/dates.ts` (aviso #190, `NowBlock.tsx:24`)
- Nuevo `formatDuration(min)` con espacio duro (` `) entre la cifra y la unidad: «45 min», «2 h», «1 h 30 min».
- `NowBlock.tsx` y `CapacityBanner.tsx` dejan su copia local y usan este.
- Test en `dates.test.ts` que compruebe el espacio duro.
- `DayStartFlow` y `routines/schedule.ts` tienen la misma copia, pero son de la fase 5: se anota en el PR y no se tocan.

### `TaskBlock.tsx` (avisos #190: `div` con clic y check de 14 px)
- **Aspecto (decisión del usuario):** superficie neutra (`bg-surface`, `border-border`, `rounded-md`). El color de la tarea va en un filete izquierdo de 2 px (`shadow-[inset_2px_0_0_<color>]`) y deja de teñir el fondo. Lo hecho se ve con el check lleno y el texto tachado en `text-muted` (ajuste 5).
- **Teclado:** el título pasa a ser un `button` que cubre todo el bloque (patrón de enlace estirado). Su `aria-label` es «título, 09:00–10:00» y abre la ficha con `openEdit`, que es la alternativa a mover y redimensionar (2.5.7).
- El arrastre sigue en el contenedor. Un `ref` `suppressClick` evita que, tras arrastrar, el clic abra la ficha. El `pointerup` sin movimiento deja de llamar a `openEdit` (ahora lo hace el clic del botón), así no se abre dos veces.
- **Check:** se reutiliza `TaskCheck` de `features/tasks` y se mantiene `useCelebratedToggle`. En móvil el área de toque es de 44 px de ancho. En bloques bajos, la altura queda limitada por `overflow-hidden`, con un mínimo de 24 px (ajuste 6).
- **Botón de foco:** tamaño visible igual, con área de toque de 44 px en móvil y 28 px en escritorio (mismo truco `after:` que `TaskCheck`).
- Horas del bloque en `font-mono`, por la Regla de las Cifras en Mono.

### `Timeline.tsx`
- Etiquetas de hora y franja «07:00–12:00» en `font-mono` (DESIGN.md: horas en mono).
- Contenedor con `rounded-md` y `border-border`, como en Línea. Sin cambios de lógica: el modo compacto de #209 se mantiene.
- `DayColumn` es de la 4.2. Aquí solo se toca si el bloque lo exige.

### `OverdueTasks.tsx`
- Acciones en bloque y «Ver las N restantes» con `Button variant="ghost" size="sm"` y `max-md:min-h-11`.
- «A hoy» con `text-accent-text`, que es el token de texto en acento.
- Filas con `min-h-row`, `text-ui` y `max-md:min-h-11`. El título pasa de `text-sm` a `text-ui`.
- El atraso («hace 3 días») sigue en ámbar y con texto: no depende solo del color.

### `CapacityBanner.tsx`
- `div` con `role="status"`, filete de 1 px, `rounded-md` y `text-ui`, sin superficie ámbar. El exceso se distingue por el icono de aviso y el texto, con el ámbar solo en el icono (ajuste 2).
- Usa el `formatDuration` compartido.

### `NorthStarCallout.tsx`
- `text-sm` pasa a `text-ui`. «Elegir» usa `text-accent-text`.
- El botón del título y el enlace tienen área de toque de 44 px en móvil. La racha sigue en Instrument Sans con `tabular-nums`.
- Las tarjetas mantienen `Card` y la `border-dashed` para el vacío.

### `UnscheduledTray.tsx`
- **Teclado:** la fila deja de ser un `div` con `onClick`. El título pasa a ser un `button` que abre la ficha, y la ficha permite poner hora: es la alternativa a arrastrar al timeline. Hay una sola parada de Tab por fila, sin `tabIndex` en la fila (ajuste 4).
- Las subtareas usan `TaskCheck` en lugar del círculo de 14 px sin `aria-label`, y su toggle sigue igual (`toggleTaskDoneWithFeedback`).
- El botón «+» tiene `aria-label="Añadir tarea"` y `max-md:size-11`.
- Estimación y contadores en Instrument Sans con `tabular-nums`. Etiquetas con el estilo de chip de Línea.

## Fuera de alcance
- `DayColumn`, `WeekView` y `PlanningPage` van a la 4.2.
- Las copias de `formatDuration` de las fases 5 y 6 no se tocan.
- El migrado a `<dialog>` va a la fase 6.

## Verificación
- `npm run build`, `npm test` y `npm run lint` en verde. Tests nuevos:
  - `formatDuration` con espacio duro;
  - `TaskBlock`: Enter en el botón abre la ficha, y el check tiene nombre accesible y alterna;
  - `UnscheduledTray`: el título es un botón que abre la ficha.
  - Se mantiene `Timeline.test.tsx`.
- Humo por CDP en `docs/design/rediseno-v2/fase-4/humo-hoy.mjs`:
  - Tab llega al bloque y Enter abre la ficha, y al cerrarla el foco vuelve al bloque;
  - arrastrar un bloque sigue moviéndolo y no abre la ficha;
  - sin scroll horizontal a 375.
- Capturas en `fase-4/capturar-hoy.mjs`, con datos demo: Hoy con timeline, atrasadas, aviso de capacidad, objetivo y bandeja, en claro y oscuro, a 1440 y 375. Sin GIF, porque no hay movimiento nuevo.
- Medidas frente a la integración: JS inicial gzip, CSS, JS total y precache.
- `/impeccable audit` y `web-design-guidelines`. Comprobar Virtualización y Cabina.
- Memoria `project-rediseno-v2-fases` al día antes de la PARADA.
