# Rediseño v2 · Plan de las fases 3 (Tareas y Proyectos) y 4 (Planificación)

## Contexto
- Electron espera a que `rediseno-v2/integracion` se fusione en `main` (memoria `project-electron-desktop-plan`).
- La integración ya tiene hechas las fases 0, 1, 2 y C, y los retos R0-R3. Faltan las fases 3 a 6 y el PR final.
- Las fases 3-6 no estaban escritas en ningún documento ni issue. Solo había pistas en el plan de la fase 2 y en el PR #190:
  - deslizar para completar en móvil va a la fase 3;
  - Timeline, OverdueTasks, CapacityBanner, NorthStarCallout, UnscheduledTray y TaskBlock van a la fase 4;
  - HabitCard va a la fase 6.
- El usuario fijó el reparto el 2026-12-20; este plan lo recoge.
- Al aprobarse, se copia a `docs/design/rediseno-v2/fase-3/PLAN.md` y `fase-4/PLAN.md` (regla de CLAUDE.md).
- Esta sesión no ejecutó `git fetch` (modo plan). Se leyó `origin/rediseno-v2/integracion` (4967fea) con refs locales, que pueden estar desfasadas.

## Arranque (antes de 3.0)
1. `git fetch origin`: trae las refs nuevas sin tocar el código local.
2. `git switch rediseno-v2/integracion` (o `-c ... --track origin/...` si no existe en local).
3. `git merge origin/main`: trae #202 (deps).
4. `npm ci`, con `vite preview` parado.
5. **Si `origin/main` u `origin/rediseno-v2/integracion` ya no apuntan a abe1678 / 4967fea, PARO y aviso antes de seguir.**

## Orden y paradas de la fase 3
3.0 (solo informe) → 3.1 → 3.2 + 3.4 juntos → 3.3 → 3.5. PARADA al abrir cada PR. La fase 4 no empieza sin el OK del usuario.

## Documentos que se guardan (en el PR de 3.1, el primero con código)
- `docs/design/PLAN-REDISENO.md`: sección nueva «Rediseño v2: mapa de fases», con las fases 3-6, el PR final y Rutinas en la fase 5.
- `docs/design/rediseno-v2/fase-3/PLAN.md` y `fase-4/PLAN.md`: copia de este plan.
- `CLAUDE.md`: se comprueba si dice lo que sigue y, si no, se corrige en ese mismo PR.
  - Capturas: sin capturas «antes». Solo las pantallas y estados que cambian, en claro y oscuro, a 1440 y 375.
  - GIF solo si hay movimiento nuevo.
  - Por PR, solo `/impeccable audit` y web-design-guidelines.
  - modern-web-guidance, una sola vez antes del PR final a `main`.

## Reglas que aplican (CLAUDE.md, «Rediseño v2 · reglas fijas», con los ajustes de arriba)
- Todo va a la integración, con «Parte de #N».
- Antes de cada fase: `git fetch` y merge de `main`. Ahora `main` lleva #202 (deps, happy-dom 21), así que después toca `npm ci`.
- Las fases 3 y 4 necesitan OK explícito, con PARADA al abrir cada PR.
- Cada PR lleva:
  - capturas solo de lo que cambia (`fase-1/capturar-app.mjs`);
  - medidas de bundle y precache;
  - `/impeccable audit` y web-design-guidelines;
  - comprobación de Virtualización y Cabina.
- Solo UI: sin lógica, sin esquema de Dexie y sin cambiar el comportamiento de los primitivos.
- Dos cosas se aplazan a la fase 6: no se migra `Dialog` a `<dialog>` y los Input no pasan a 16 px.
- La reescala de `text-sm` a `text-ui` se aplica en cada pantalla dentro de su fase.

## Fase 3 · Tareas y Proyectos
Issue padre: **«Rediseño v2 · Fase 3: Tareas y Proyectos con Línea»**.

**3.0 · Comprobación funcional (sin PR salvo que falte algo)**
- Ya existen proyectos con sus tareas:
  - `ProjectDetailPage` usa `getTasksForProject` y `createTask({ title, projectId })`.
- Ya existen tareas que se repiten cada día:
  - `RecurrenceRule` con `freq: 'daily'`, de la Fase 9;
  - `RepeatSection` ofrece «Días».
- Paso: probarlo en el navegador con datos demo.
  - Crear un proyecto, añadirle tareas y una tarea diaria.
  - Completar una ocurrencia y ver que se genera la siguiente.
- Si falta algo, se abre un issue funcional aparte y su PR va antes del restilado, nunca mezclado con él.

**3.1 · Dividir TasksPage (#104, solo la parte de TasksPage)**
- Merece la pena porque TasksPage tiene 816 líneas y el restilado toca la cabecera, los filtros, las filas y la selección.
- Se parte en `TasksHeader`/filtros, `TaskTable`/`TaskRow` y la selección múltiple.
- Sin cambio visual. Se verifica en el navegador:
  - selección con Shift y j/k;
  - vistas guardadas y borrador de filtros;
  - atajos y arrastre.
- TaskForm (754 líneas) se parte solo si 3.3 lo pide. Ya tiene `form/RepeatSection` y `SubtasksSection`.
- PR «Parte de #104 y #N». #104 se cierra en el PR final a `main`.

**3.2 · Lista de Tareas con Línea**
- Archivos: TasksPage y las piezas de 3.1, `PriorityBars` y `TaskQuickMenu`.
- `TaskRow` se hace compartible para que Proyectos la reutilice.

**3.3 · Formularios de tarea**
- Archivos: `TaskForm`, `QuickAddDialog`, `LogTimeDialog`, `RepeatSection` y `SubtasksSection`.
- Se conserva Ctrl+Enter, «Crear otra» y «Más» plegado.
- Se sigue sin anidar Dialog dentro de Dialog.

**3.4 · Proyectos**
- Archivos: `ProjectsPage`, `ProjectDetailPage` y `ProjectForm`, que usan la `TaskRow` de 3.2.
- `c` crea un proyecto y `n` sigue siendo nueva tarea.

**3.5 · Deslizar para completar en móvil**
- Gesto nuevo sobre `TaskRow`: `drag="x"` de `motion`, sin dependencias nuevas, con presets de `motion.ts`.
- El botón de completar sigue estando (WCAG 2.5.7).
- Celebración solo en la transición de no hecha a hecha, y con `useCelebrationEnabled()`.
- Con reduced-motion, solo un fundido.
- No debe robar el scroll vertical. No funciona en escritorio.
- Umbral claro: se completa si el desplazamiento supera la mitad del ancho de la fila o la velocidad es alta. Si no, la fila vuelve a su sitio con un spring.
- Siempre sale el toast con «Deshacer».
- En una tarea recurrente, deshacer borra también la ocurrencia nueva generada. Hay que ver si el «Deshacer» actual ya lo hace; si no, ese arreglo va en un commit aparte con test.
- Sin doble celebración: el toast avisa y no celebra.
- Se prueba en Tareas y dentro de Proyectos, que usa la misma `TaskRow`.
- Es una interacción nueva, por eso va en un PR propio, con GIF normal y con reduced-motion.

3.2 y 3.4 van juntos en un PR, porque comparten `TaskRow`.

## Fase 4 · Planificación
Issue padre: **«Rediseño v2 · Fase 4: Planificación con Línea»**.

**4.1 · Timeline y piezas de planificación en Hoy**
- Archivos: `Timeline`, `TaskBlock`, `OverdueTasks`, `CapacityBanner`, `NorthStarCallout` y `UnscheduledTray`.
- Cierra los avisos que quedaron de la fase 2 (PR #190):
  - `TaskBlock.tsx:166` usa clic en un `div`: pasa a un `button` o a un enlace con foco y teclado;
  - el botón de completar mide 14 px: zona de toque de 44 px en móvil;
  - `NowBlock.tsx:24`: `formatDuration` con espacio duro.
- `NorthStarCallout` va aquí aunque sea de objetivos, porque se ve en Hoy y la fase 2 lo dejó para la 4.

**4.2 · Página de Planificación**
- Archivos: `PlanningPage`, `WeekView`, `WeekGrid`, `DayColumn`, `MonthView`, `WeeklyReviewDialog` y `WeeklyReviewSettings`.
- Hay que comprobar que todo lo que se hace arrastrando tiene otra forma de hacerse (2.5.7). Si falta, se añade un menú «Mover a…» en el mismo PR, porque es accesibilidad y no lógica.

**4.3 · Virtualización y Cabina (solo visual)**
- Archivos: `Virtualization.tsx`, `themes/ThemeA-C` y `ThemePreview`.
- Se cierra la deuda de colores escritos a mano de esta zona, que es la mayor de las 66 que quedan. Se usan los alias `--color-*`.
- Las escenas 3D (three y R3F, ya instalados) no se tocan salvo que el chrome lo exija.
- Las skills 3D se retiraron en el PR #173 (tag `skills-temporales-off`). Si 4.3 las necesita, se recuperan desde ese tag, previo OK del usuario.

Fuera de la fase 4: `GoalsBoard`, `GoalCard`, `GoalSection`, `GoalForm` y `AttributePortfolio` van a la fase 5 (Objetivos).

## Después (esbozo)
| Fase | Alcance |
|---|---|
| 5 | Hábitos (con HabitCard y los nombres a 272 px), Objetivos, Estadísticas y Rutinas |
| 6 (última) | Ajustes, Plugins y Copias; migración a `<dialog>` nativo; Input a 16 px; pasada final de modern-web-guidance |
| PR final | De la integración a `main`, con OK. Cierra #176, #183, #187, #189, #191, #197, #104, #N(3) y #N(4) |

**Ajustes y Copias, al final y solo con restilado visual** (tokens, filas `SettingRow` y tarjetas).
- No se rediseña su flujo ni se añaden funciones.
- Electron los rehará después: carpeta de copia, importar la copia de la PWA, autoarranque y API key en safeStorage.
- Así se evita restilar dos veces y se reducen los conflictos al fusionar.

**Rutinas** (`src/features/routines`) va a la fase 5 (decidido).

## Riesgos
- **Tests que miran clases o estructura:** se conservan textos, roles y aria. Si un test cambia, se ajusta sin cambiar lo que comprueba.
- **División de TasksPage:** puede romper la selección con Shift, las vistas guardadas o el arrastre. Por eso va en un PR sin cambio visual y se verifica en el navegador.
- **Deslizar en móvil:** puede chocar con el scroll vertical, con el dock y con los `layoutId`. Hay que probarlo en un móvil real.
- **Recurrencia:** completar una ocurrencia genera la siguiente, y no debe celebrar dos veces ni celebrar al deshacer.
- **Tailwind `@utility`:** falla en este proyecto; hay que mirar el CSS compilado.
- **Three.js:** el rendimiento de Virtualización hay que medirlo antes y después. Cabina tiene que seguir funcionando.
- **Refs desfasadas:** este plan no hizo fetch. Puede haber más commits en `main` o en la integración.
- **Tamaño:** cada fase tiene unas 2300 líneas de UI. Hay que mantener los PRs pequeños y no agrupar 3.3 con 3.5.

## Verificación por PR
1. `npm run build`, `npm run test` y `npm run lint` en verde (o `verify`).
2. Capturas solo de lo que cambia (claro y oscuro, 1440 y 375) en `docs/design/rediseno-v2/fase-N/`. GIF solo si hay movimiento nuevo.
3. Prueba manual: teclado completo, el foco vuelve a su origen, sin scroll horizontal a 375 y reduced-motion.
4. Virtualización y Cabina, con captura.
5. Medidas de bundle y precache, más `/impeccable audit` y web-design-guidelines.
6. PARADA para el OK.
