# Rediseño v2 · 4.2: Página de Planificación con Línea

## Context
Fase 4 (padre #212). La 4.1 (#214, Timeline y piezas de Hoy) está abierta, no fusionada: la integración sigue en d6cd0c5. La 4.2 pasa a Línea la página de Planificación (Semana, Mes) y la revisión semanal, y cierra huecos de accesibilidad: controles sin nombre, interactivos anidados en Mes, semana ilegible a 375 px, estado de capacidad solo con icono. Decisiones del usuario (2026-12-20): fusiono yo #214; Semana en móvil = tira de días + 1 columna; para WCAG 2.5.7 basta la ficha (sin menú «Mover a…»).

## Paso 0 · Git
1. `gh pr checks 214` en verde → `gh pr merge 214 --squash` (OK del usuario en este plan). Avisar con el hash.
2. `git switch rediseno-v2/integracion && git pull`; `git fetch` y, si `main` avanzó, merge de `main`.
3. Issue «Rediseño v2 · 4.2: página de Planificación con Línea» (Parte de #212). Rama `rediseno-v2/fase-4-2-planificacion`. `npm ci`.
4. Copiar este plan a `docs/design/rediseno-v2/fase-4/PLAN-4.2.md`.

## Cambios (todo en `src/features/planner/`)
**PlanningPage.tsx** — cabecera a Línea (como `TasksPage`/`TodayView`: h1 `text-xl` `tracking-[-0.02em]`), `p-4` en móvil. `GoalSection`/`GoalsBoard` no se tocan (fase 5).

**WeekView.tsx** — navegación: flechas con `IconButton` (o `aria-label` «Semana anterior/siguiente»), 44 px en móvil; «Hoy» en `text-accent-text`. Rango con `tabular-nums`. Estado nuevo `selectedDay` (hoy si cae en la semana; si no, el primero) para móvil.

**WeekGrid.tsx** — 
- Cabecera de día: hoy con `text-accent-text` + forma (punto/subrayado), no solo color. Sobrecarga: icono + texto sr-only «Sobrecargado» y `title` (estado con forma y texto).
- Horas del eje en `font-mono` (Regla de las Cifras en Mono, como 4.1).
- Móvil (`useMediaQuery('(max-width: 767px)')`, ya usado en 3.5): tira de 7 días (botones con `aria-pressed`, día abreviado + número, 44 px) y una sola `DayColumn` ancha con `columnWidth={null}` (sin arrastre entre días), `columnCount={1}`. Escritorio: 7 columnas como ahora.

**DayColumn.tsx** (lo usa también `Timeline` en Hoy) — línea de ahora de `bg-danger` a `accent` (danger es solo destructivo; ahora = progreso). Indicador de soltar a `accent` sin cambios de lógica. Clic en hueco vacío sigue creando; la alternativa de teclado es `n` global (no se reasigna).

**MonthView.tsx** — quitar interactivos anidados (`div onClick` y `span role=button` dentro de `button`):
- Celda = `div` con el número del día como `button` («Nueva tarea el d de MMMM») que llama `openCreate`.
- Chips = `button` que abren `openEdit`; hecho = tachado + `text-muted` (sin `opacity-50`, como 4.1).
- «+N más» = `Link` a `/?d=key`.
- Fuera de mes: `text-faint` en vez de `opacity-40` (contraste ≥ 4,5:1). Hoy: número con relleno acento (ya) + `aria-current="date"`.
- Navegación igual que WeekView. En 375: chips solo punto + número de tareas si no caben (sin scroll horizontal).

**WeeklyReviewDialog.tsx** — indicador de pasos con texto «Paso n de 3» (`aria-live` polite); «Llevar/Descartar» con `aria-pressed` o `ToggleGroup` (primitivo existente, sin tocarlo); iconos decorativos `aria-hidden`; enlace IA en `text-accent-text`; cifra «Completaste X de Y» en `tabular-nums`. Lógica sin cambios.

**WeeklyReviewSettings.tsx** — retoques Línea (`text-ui`, filas `h-row` mín.), contador «arrastrados/soltados» `tabular-nums`. Lógica sin cambios.

## 2.5.7 (arrastrar)
Ficha (clic o Enter en el bloque, desde 4.1) cambia fecha, inicio y estimación. Test nuevo: abrir ficha desde un `TaskBlock` de la semana, cambiar día/hora/estimación y comprobar `scheduledDate/Start/End`. La bandeja de Hoy ya tiene Alt+flechas. Nota en el PR.

## Tests nuevos
- `MonthView.test.tsx`: sin interactivos anidados; chip abre ficha; número crea tarea con fecha; «+N más» enlaza a `/?d=`.
- `WeekGrid.test.tsx`: en móvil (mock `matchMedia`) una sola columna y la tira cambia de día; sobrecarga tiene texto accesible.
- Test de la ficha como alternativa al arrastre (arriba).
- Sin cambios de primitivos ni de Dexie.

## Verificación y entrega
- `npm run build`, `npm test`, `npm run lint` en verde; `verify` en CI.
- Humo CDP `docs/design/rediseno-v2/fase-4/humo-planificacion.mjs` (base: `humo-hoy.mjs`, `demo.mjs`): Tab por Semana y Mes, Enter en bloque abre ficha y el foco vuelve, arrastrar mueve sin abrir ficha, tira móvil cambia de día, sin scroll horizontal a 375, sin errores de consola. Revisar que Hoy (Timeline) sigue bien con la línea de ahora nueva.
- Capturas `capturar-planificacion.mjs`: Semana, Mes y revisión semanal; claro/oscuro, 1440/375; solo demo. Sin GIF (sin movimiento nuevo).
- Medidas frente a la integración: JS inicial gzip, CSS, JS total, precache.
- `/impeccable audit` y `web-design-guidelines`; comprobar Virtualización y Cabina.
- PR «Parte de #N» hacia `rediseno-v2/integracion`. Fase 4 es grande: PARADA al abrir el PR, sin fusión hasta OK. Memoria `project-rediseno-v2-fases` al día.
