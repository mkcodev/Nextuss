import type { TaskColumnKey, TaskStatus } from '../../db/types'

/** Filas que se montan de una vez; `listAllTasks` no tiene tope, así que el resto llega con "Mostrar más". */
export const ROWS_PAGE_SIZE = 100

export const STATUS_LABELS: Record<TaskStatus, string> = {
  inbox: 'Inbox',
  backlog: 'Backlog',
  planned: 'Planificada',
  done: 'Hecha',
}

export const COLUMN_LABELS: Record<TaskColumnKey, string> = {
  priority: 'Prioridad',
  project: 'Proyecto',
  tags: 'Etiquetas',
  scheduledDate: 'Programada',
  dueDate: 'Límite',
  estimateMin: 'Estimación',
}

export function toggleInArray<T>(arr: T[] | undefined, value: T): T[] {
  const current = arr ?? []
  return current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
}
