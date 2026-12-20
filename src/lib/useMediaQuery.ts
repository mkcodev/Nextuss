import { useSyncExternalStore } from 'react'

/** Suscribe un componente a una media query (se actualiza al cambiar, p. ej. al girar el móvil). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
