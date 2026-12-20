# Rediseño v2 · Fase 4: Planificación (plan)

Extracto del plan aprobado el 2026-12-20; el plan completo, con el contexto, las reglas y los riesgos, está en [fase-3/PLAN.md](../fase-3/PLAN.md). La fase 4 no empieza sin OK explícito.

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
