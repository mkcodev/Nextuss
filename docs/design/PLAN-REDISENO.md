# Plan del rediseño UX/UI

Checklist para no olvidar nada. Cubre la Fase 22 (#21, #6: TaskForm) y la Fase 23 (#22: sistema de diseño).
Marca `[x]` al terminar cada paso. **TÚ** = lo haces tú, **CLAUDE** = se lo pides a Claude.

## Herramientas instaladas

| Herramienta | Cómo se usa | Para qué |
|---|---|---|
| `frontend-design` (plugin oficial) | Automática al trabajar en UI | Evitar diseño genérico, decisiones estéticas deliberadas |
| `impeccable` | `/impeccable <comando> <objetivo>` | Crítica, auditoría, pulido y animación de UI existente |
| `web-design-guidelines` (Vercel) | `/web-design-guidelines src/features/tasks/TaskForm.tsx` | Auditoría de reglas UX/accesibilidad (salida `archivo:línea`) |
| `ui-ux-pro-max` | Automática, o pedir "busca paletas/tipografías" | Catálogo de paletas, tipografías y estilos |
| Claude in Chrome | Pedir "verifícalo en el navegador" | Ver el resultado real con capturas |

Comandos de Impeccable más útiles: `critique` (jerarquía/claridad), `audit` (a11y/responsive), `shape` (planificar antes de codificar),
`polish` (pulido final), `animate` (movimiento), `harden` (errores/casos límite), `distill` (quitar lo que sobra), `bolder`/`quieter`.

## Pasos

### 0. Preparación
- [x] CLAUDE: instalar skills, versionarlas y crear esta guía (#30).

### 1. Contexto de diseño
- [x] TÚ: reiniciar Claude Code (`/exit` y abrir de nuevo) para que carguen las skills.
- [x] TÚ + CLAUDE: `/impeccable init` → `PRODUCT.md` (#32). Te preguntará por el público, la personalidad de la marca, etc. Responde con lo que sientas;
      Claude te ayuda a redactarlo. Idea base: app personal de productividad para TDAH → calma, claridad, poca carga visual, rapidez.

### 2. Referencias visuales
- [x] CLAUDE: 9 capturas en `docs/design/refs/` con `refs/NOTAS.md` (solo locales: repo público).
- [-] TÚ (omitido por decisión): escribir en `refs/NOTAS.md` qué te gusta / no de cada una. Opcional: capturas de Todoist/TickTick por dentro.

### 3. Diagnóstico (sin tocar código)
- [x] CLAUDE: `/impeccable critique` sobre la app (formularios, Hoy, Tareas, Hábitos).
- [x] CLAUDE: `/web-design-guidelines` sobre los 4 formularios.
- [x] CLAUDE: juntar ambos en `docs/design/AUDITORIA.md` con prioridades. TÚ lo lees y dices qué te importa más. → Hecho (#34): formularios primero, estética sobria tipo Linear.

### 4. Dirección visual → `DESIGN.md`
- [x] CLAUDE: proponer direcciones visuales con páginas de ejemplo (`docs/design/direcciones/`, 7 direcciones + mezclas, #36).
- [x] TÚ: elegir. → **F · Herramienta precisa + bloque "Ahora" del plano técnico**.
- [x] CLAUDE: escribirla en `DESIGN.md` (raíz del repo, lo leen las skills) + contrato en `.impeccable/surfaces/src-app.md`.

### 5. Sistema de diseño base (#22, rama propia)
- [x] Tokens y color (#38, PR #39): paleta de DESIGN.md, radios, sin cian/brillos/cuarzo, texto mínimo 12px, prioridades por tema, paleta única.
- [x] Primitivos (#40, PR #41): Dialog (aviso de cambios, Esc, clic fuera, foco), Button tamaños + guardando, Tabs = SegmentedControl, ToggleGroup, campos, nav.
- [x] Páginas (#42, PR #43): Hoy con bloque Ahora y atrasadas resumidas, Tareas, Hábitos, cabeceras sin etiquetas en mayúsculas.

### 6. TaskForm (#6/#21, rama propia) — el modelo para el resto
- [x] Diseño: vista "Tarea completa" de la dirección F (ya elegida en el paso 4, sin nueva ronda de variantes).
- [x] Implementado: título grande + notas, fichas (prioridad, fecha, proyecto, estimación), "Más" plegado con resumen, subtareas también al crear, "Crear otra", Ctrl+Enter.
- [ ] TÚ: probarlo creando y editando 3 tareas reales.

### 7. Resto de formularios (misma receta, 1 rama/PR cada uno)
- [x] ProjectForm (#48)  - [x] HabitForm (#49)  - [x] GoalForm (#47)

### 8. Páginas y estados
- [x] Estados vacíos y de carga con el estilo de DESIGN.md (Skeleton visible, EmptyState legible); Tareas distingue "sin tareas" de "nada en esta vista".
- [x] Primer uso: la bienvenida ya no se abre junto a "Empezar el día"; sin revisión semanal ni ritual cuando no hay nada.
- [x] Fechas legibles en Objetivos e Informes ("Semana del 21 al 27 sept", "Septiembre de 2026").
- [x] Listas con animación de entrada/salida (atrasadas, subtareas, bloque Ahora), respetando reduced-motion.

### 9. Pulido final
- [x] Re-crítica con el mismo método que AUDITORIA.md: **25/40 → 27/40**, detector de código a 0 (#55).
- [x] Lote de arreglos: pérdida de datos, errores visibles, teclado (radiogroup con flechas, foco dentro del diálogo), NumberInput, semana en lunes, sin culpa, contraste, móvil (#55).
- [x] Tareas como lista del sistema con j/k, semana L–D en Hábitos, Hoy más ligero (#56).
- [x] DESIGN.md regenerado desde el código real (#57).

## Reglas que no cambian
- Nada de emoji: solo iconos Lucide lineales.
- No tocar modelo de datos, esquema Dexie ni lógica de negocio en el rediseño.
- Desktop-first; móvil "mínimo viable" pero sin nada inaccesible.
- `@utility` de Tailwind v4 falla en este proyecto: verificar el CSS compilado o usar clases normales.
- No anidar `Dialog` dentro de `Dialog` (rompe el posicionamiento por el `transform` de framer-motion).
- Siempre **3 variantes** antes de implementar algo visual importante.

## Cómo dar feedback de diseño (para quien no es diseñador)
- Di **qué** y **dónde**: "los botones de prioridad se ven apretados" mejor que "no me gusta".
- Compara: "más como Linear", "menos cargado que ahora".
- Haz captura y marca con un círculo lo que falla; pégala en el chat.
- Vocabulario útil: *jerarquía* (qué se ve primero), *densidad* (cuánto cabe), *contraste*, *espaciado*,
  *divulgación progresiva* (mostrar lo avanzado solo al pedirlo), *microinteracción* (respuesta a un clic).
- Lectura corta recomendada: *Refactoring UI* (Wathan y Schoger).

## Rediseño v2: mapa de fases

Hoja de ruta de la v2 (dirección Línea). Las fases 3 a 6 se fijaron el 2026-12-20; el plan de cada una vive en
`docs/design/rediseno-v2/<fase>/PLAN.md` y las reglas que mandan, en `CLAUDE.md` («Rediseño v2 · reglas fijas»).
Todo va a `rediseno-v2/integracion`; solo el PR final va a `main`.

| Fase | Alcance | Estado |
|---|---|---|
| A, A2 | Direcciones visuales; elegida Línea | hecha |
| 0 | Tokens de Línea | hecha |
| 1 | Motion, primitivos y navegación | hecha |
| C | Ajuste de la microcelebración | hecha |
| 2 | Hoy con Línea | hecha |
| Retos R0-R3 | Página de retos, datos y plugin | hecha |
| 3 | Tareas y Proyectos (división de `TasksPage`, lista, formularios, deslizar para completar en móvil) | hecha (#203) |
| 4 | Planificación: Timeline y `TaskBlock` (4.1) y página de Planificación (4.2); Virtualización/Cabina (4.3) descartada | hecha (#212) |
| 5 | Hábitos (con `HabitCard`), Objetivos, Estadísticas y Rutinas; incluye #193 (XP sin `gamification`; Virtualización pendiente) | hecha (#217) |
| 6 | Ajustes, Plugins y Copias; migración a `<dialog>` nativo; Input a 16 px; pasada final de `modern-web-guidance` | pendiente |
| Final | PR de la integración a `main`, con OK explícito | pendiente |

Ajustes y Copias van al final y solo con restilado visual (tokens, filas y tarjetas): no se rediseña su flujo ni se
añaden funciones, porque la app de escritorio con Electron los rehará (carpeta de copia, importar la copia de la
PWA, autoarranque y clave de API en `safeStorage`).
