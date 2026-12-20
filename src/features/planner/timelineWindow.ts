/** Franja compacta de la línea de tiempo de Hoy: 5 horas, 1 antes y 3 después del ancla (la hora actual,
 *  o la primera tarea con hora en otros días), siempre dentro del horario del día. Si el día dura 5 horas
 *  o menos, no hay nada que compactar y devuelve el día completo. */
export const COMPACT_SPAN_HOURS = 5

export interface HourWindow {
  startHour: number
  endHour: number
}

export function compactWindow(dayStartHour: number, dayEndHour: number, anchorMin: number | null): HourWindow {
  if (dayEndHour - dayStartHour <= COMPACT_SPAN_HOURS) return { startHour: dayStartHour, endHour: dayEndHour }
  const anchorHour = anchorMin == null ? dayStartHour : Math.floor(anchorMin / 60)
  const startHour = Math.min(Math.max(anchorHour - 1, dayStartHour), dayEndHour - COMPACT_SPAN_HOURS)
  return { startHour, endHour: startHour + COMPACT_SPAN_HOURS }
}

/** ¿Se ve (aunque sea en parte) un bloque de `startMin` a `endMin` dentro de la franja? */
export function overlapsWindow(startMin: number, endMin: number, win: HourWindow): boolean {
  return startMin < win.endHour * 60 && endMin > win.startHour * 60
}
