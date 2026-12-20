/** Umbrales del gesto de deslizar para completar (`TaskRow`). */
export const SWIPE_DISTANCE_RATIO = 0.5
export const SWIPE_VELOCITY = 500

/** Completa si se arrastró a la derecha más de la mitad del ancho de la fila o con velocidad alta
 *  (px/s) y un mínimo de recorrido. Hacia la izquierda nunca completa. */
export function shouldCompleteSwipe(offsetX: number, velocityX: number, width: number): boolean {
  if (offsetX <= 0 || width <= 0) return false
  if (offsetX >= width * SWIPE_DISTANCE_RATIO) return true
  return velocityX >= SWIPE_VELOCITY && offsetX >= 24
}
