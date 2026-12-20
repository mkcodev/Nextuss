# Rediseño v2 · Fase 5: Hábitos, Objetivos, Estadísticas y Rutinas (plan)

## Context
La fase 4 termina con #216 (4.2), que sigue ABIERTO; el usuario autoriza fusionarlo. La 4.3 (Virtualización/Cabina) está descartada.
Toca la fase 5 del mapa (`docs/design/PLAN-REDISENO.md`): llevar a la dirección Línea Hábitos (`HabitCard`, nombres a 272 px), Objetivos, Estadísticas y Rutinas.
Decisiones del usuario (2026-12-20):
- celebrar los hábitos;
- añadir «Subir/Bajar» para reordenar (2.5.7);
- meter #193 (XP sin gamification) en 5.1 y 5.2.

Hallazgos de la exploración:
- `HabitCard.tsx`: el color del hábito se usa como superficie (`${color}14` de fondo). DESIGN.md:330 dice que solo puede ser punto o muestra.
- `HabitCard.tsx`: el check mide 36 px (`h-9`) y +/− usan el `IconButton` por defecto. Falta la zona de 44 px en móvil.
- Reordenar hábitos (`HabitsPage.tsx:135`) y rutinas (`RoutinesPage.tsx:114`) solo funciona arrastrando o con Alt+flechas (`src/lib/useDragReorder.ts:61`).
- `RoutinePlayer.tsx:200,380,482` escribe las transiciones a mano. La regla dice que salgan de `src/design/motion.ts`.
- `InformesTab.tsx:112-129` tiene su propia navegación de periodo. Se puede reutilizar `planner/PeriodNav.tsx`.
- `HabitosTab.tsx:184` usa `rounded-lg` y una cabecera de orden pequeña.
- `CalendarHeatmap.tsx:165`: hay que revisar el clic en las celdas (rol y teclado).
- #193: `setHabitLog` (habits.ts), goals.ts y `toggleTaskDone` (tasks.ts) suman XP sin comprobar el plugin. El patrón que sirve ya existe en `src/db/repositories/challenges.ts:28` (`isPluginEnabled('gamification') ? amount : 0`).

## Paso 0 · Cerrar la fase 4
1. `gh pr checks 216`: comprobar que `verify` está en verde. Si falla por las intermitencias conocidas, `gh run rerun --failed`.
2. `gh pr merge 216 --squash` hacia la integración. Cerrar #215 y #212 con un comentario.
3. `git switch rediseno-v2/integracion && git pull`. Luego `git fetch` y, si `main` avanzó, `git merge origin/main`. Después `npm ci`.
4. Actualizar `PLAN-REDISENO.md`: fases 3 y 4 «hecha», fase 5 «en curso (#N)». Va en el primer PR de la fase.
5. Issue padre «Rediseño v2 · Fase 5: Hábitos, Objetivos, Estadísticas y Rutinas con Línea».
6. Un issue hijo por PR. Copiar este plan a `docs/design/rediseno-v2/fase-5/PLAN.md`.

## PRs (cada uno con «Parte de #N», hacia la integración)
La fase 5 no figura entre las que necesitan OK (3 y 4). Aun así, 5.1 y 5.2 cambian lógica de XP, así que llevan PARADA al abrir el PR. 5.3 y 5.4 las fusiono yo si `verify` está en verde y no tocan primitivos ni Dexie; aviso después con el hash.

**5.1 · Hábitos + XP de hábitos y tareas (#193, parte 1)**. PARADA.
- Archivos: `HabitsPage`, `HabitCard`, `WeekStrip`, `HabitForm`, `habits/actions.ts`, `db/repositories/habits.ts` y `tasks.ts`.
- Color del hábito: solo como punto o muestra (filete o punto junto al icono). El icono va sobre la superficie neutra.
- Nombre hasta 272 px y luego `truncate` con `title`.
- Zonas de toque de 44 px en móvil: check, +/− y botón del icono.
- Celebración: `Celebration` y `useCelebrationEnabled()` en la transición de no hecho a hecho causada por el usuario.
  - Binario o negativo: al marcar.
  - Cantidad o duración: al llegar a la meta.
  - Deshacer y bajar no celebran.
  - Modelo: `tasks/useCelebratedToggle.ts`. Se crea un hook gemelo para hábitos, sin cambiar el de tareas.
- «Subir/Bajar»: en el menú de la tarjeta o en la fila expandida (`HabitsPage.tsx:203`). Reutiliza `reorderNeighbors` y el mismo `onMove`. `useDragReorder` no se toca.
- #193: helper `xpIfGamified(amount)` en `db/repositories/gamification.ts` (o reutilizar el de challenges si se puede exportar).
  - Se aplica en `setHabitLog` y `toggleTaskDone`: con el plugin apagado se guarda `xpAwarded = 0`.
  - Deshacer resta lo que se concedió.
  - Los avisos de XP de `tasks/actions.ts` y `habits/actions.ts` solo salen con XP > 0.
- Tests:
  - XP con el plugin apagado y encendido, sin efecto retroactivo;
  - deshacer resta lo concedido;
  - celebra solo en la transición a hecho;
  - Subir/Bajar reordena.

**5.2 · Objetivos + XP de objetivos (#193, parte 2)**. PARADA.
- Archivos: `GoalsBoard`, `GoalCard`, `GoalSection`, `GoalForm`, `AttributePortfolio`, `goalActions.ts` y `db/repositories/goals.ts`.
- Restilado Línea: cifras en `tabular-nums`, estados con forma y texto, filete de color como en las tareas.
- XP de objetivos con el mismo helper.
- #193: Virtualización (`virtualization.ts`) queda fuera porque el usuario no quiere tocar esa zona. El issue sigue abierto con un comentario que lo explica.

**5.3 · Estadísticas** (fusión mía).
- Archivos: `StatsPage`, `tabs/*`, `charts/*` y `DismissedInsightsSettings`.
- `PeriodNav` en `InformesTab`.
- `CalendarHeatmap`: celdas con `button` y `aria-label` cuando hay `onDayClick`.
- `ChartCard` y `StatTile` con los tokens de Línea. Cifras en Instrument Sans `tabular-nums`. Si hay cifras animadas, el lector de pantalla oye solo el valor final.
- `chartTheme.ts` sigue leyendo colores ya resueltos (DESIGN.md:458).
- 375 sin scroll horizontal (tabla de `HabitosTab`).

**5.4 · Rutinas** (fusión mía).
- Archivos: `RoutinesPage`, `RoutineForm`, `RoutinePlayer`, `StepKinds`, `RoutineNowCard`, `RoutineIndicator` y `previews`.
- Transiciones de `RoutinePlayer` a `PRESET`/`motionFor`. Con `reduced-motion`, solo fundidos.
- «Subir/Bajar» en la lista de rutinas.
- Botones de paso (`RoutineForm.tsx:200`) a 44 px en móvil.
- GIF normal y con reduced-motion si cambia el movimiento.

Fuera de la fase: `rituals/DayStartFlow` y `DayCloseFlow` (no están en el mapa), Virtualización y Cabina.

## Reglas
Las de CLAUDE.md, «Rediseño v2 · reglas fijas». Sin cambios de Dexie (si alguno lo exigiera: PARADA, versión nueva y test de migración). Se mantienen textos, roles y aria de los tests. `n` no se reasigna.

## Verificación por PR
1. `npm run build`, `npm test` y `npm run lint` en verde, y `verify` en CI.
2. Capturas solo de lo que cambia (claro y oscuro, 1440 y 375) con `docs/design/rediseno-v2/fase-5/capturar-*.mjs`. Humo por CDP con `humo-*.mjs`, con la receta de `fase-4/demo.mjs`.
3. Manual: teclado completo, el foco vuelve a su origen, sin scroll horizontal a 375, reduced-motion y celebración apagada en ajustes.
4. Medidas frente a la integración: JS inicial gzip, CSS, JS total y precache.
5. `/impeccable audit` y web-design-guidelines por PR. Si alguno no se pasa, se dice en el PR.
6. Virtualización y Cabina: comprobar que siguen bien (captura rápida, sin tocarlas).
7. Memoria `project-rediseno-v2-fases` al día antes de cada PARADA o aviso de fusión.
