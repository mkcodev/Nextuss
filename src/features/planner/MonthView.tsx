import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { cn } from '../../lib/cn'
import { useMediaQuery } from '../../lib/useMediaQuery'
import { dateKey, WEEKDAY_LABELS_ES_FULL } from '../../lib/dates'
import { getTasksForRange } from '../../db/repositories/tasks'
import { getOrCreateSettings } from '../../db/repositories/settings'
import { readSetting } from '../../db/settingsDefaults'
import { useTaskFormStore } from '../tasks/taskFormStore'
import { DEFAULT_ENTITY_COLOR } from '../../lib/colors'
import { PeriodNav } from './PeriodNav'

const MAX_CHIPS = 3

export function MonthView() {
  const [monthStart, setMonthStart] = useState(() => startOfMonth(new Date()))
  const desktop = useMediaQuery('(min-width: 768px)')
  const openEdit = useTaskFormStore((s) => s.openEdit)
  const openCreate = useTaskFormStore((s) => s.openCreate)
  const settings = useLiveQuery(() => getOrCreateSettings(), [])
  const weekStartsOn = readSetting(settings, 'weekStartsOn')

  const gridStart = startOfWeek(monthStart, { weekStartsOn })
  const gridEnd = endOfWeek(endOfMonth(monthStart), { weekStartsOn })
  const days = useMemo(() => {
    const list: Date[] = []
    let cursor = gridStart
    while (cursor <= gridEnd) {
      list.push(cursor)
      cursor = addDays(cursor, 1)
    }
    return list
  }, [gridStart, gridEnd])

  const tasks = useLiveQuery(
    () => getTasksForRange(dateKey(gridStart), dateKey(gridEnd)),
    [dateKey(gridStart), dateKey(gridEnd)],
  )

  const tasksByDate = useMemo(() => {
    const map = new Map<string, typeof tasks>()
    for (const t of tasks ?? []) {
      if (!t.scheduledDate) continue
      const list = map.get(t.scheduledDate) ?? []
      list.push(t)
      map.set(t.scheduledDate, list)
    }
    return map
  }, [tasks])

  const isCurrentMonth = isSameMonth(monthStart, new Date())

  return (
    <div className="space-y-3">
      <PeriodNav
        label={format(monthStart, 'MMMM yyyy', { locale: es })}
        capitalize
        prevLabel="Mes anterior"
        nextLabel="Mes siguiente"
        onPrev={() => setMonthStart((d) => addMonths(d, -1))}
        onNext={() => setMonthStart((d) => addMonths(d, 1))}
        onToday={isCurrentMonth ? null : () => setMonthStart(startOfMonth(new Date()))}
      />

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-border bg-border">
        {WEEKDAY_LABELS_ES_FULL.slice(weekStartsOn).concat(WEEKDAY_LABELS_ES_FULL.slice(0, weekStartsOn)).map((label) => (
          <div key={label} className="bg-bg-soft px-2 py-1.5 text-center text-xs font-medium uppercase text-text-muted">
            {label.slice(0, 3)}
          </div>
        ))}

        {days.map((day) => {
          const key = dateKey(day)
          const dayTasks = tasksByDate.get(key) ?? []
          const inMonth = isSameMonth(day, monthStart)
          const today = isSameDay(day, new Date())
          const dayName = format(day, "d 'de' MMMM", { locale: es })
          const count = dayTasks.length

          return (
            <div
              key={key}
              className={cn(
                'flex min-h-[92px] flex-col items-stretch gap-1 bg-bg p-1.5',
                today && 'ring-1 ring-inset ring-accent',
              )}
            >
              <button
                type="button"
                onClick={() => openCreate({ scheduledDate: key })}
                aria-label={`Nueva tarea el ${dayName}`}
                aria-current={today ? 'date' : undefined}
                title={`Nueva tarea el ${dayName}`}
                className={cn(
                  'flex min-h-6 min-w-6 items-center justify-center self-start rounded-full px-1.5 text-xs tabular-nums transition-colors max-md:min-h-11 max-md:min-w-11',
                  today ? 'bg-accent text-on-accent' : cn('hover:bg-surface-hover', inMonth ? 'text-text-muted' : 'text-text-faint'),
                )}
              >
                {format(day, 'd')}
              </button>
              {desktop ? (
                <div className="flex-1 space-y-0.5">
                  {dayTasks.slice(0, MAX_CHIPS).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => openEdit(t)}
                      title={t.title}
                      className={cn(
                        'flex w-full items-center gap-1 truncate rounded-xs bg-surface px-1 py-0.5 text-left text-xs transition-colors hover:bg-surface-hover',
                        t.status === 'done' ? 'text-text-muted line-through' : 'text-text',
                        !inMonth && 'text-text-muted',
                      )}
                    >
                      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: t.color ?? DEFAULT_ENTITY_COLOR }} />
                      <span className="truncate">{t.title}</span>
                    </button>
                  ))}
                  {count > MAX_CHIPS && (
                    <Link
                      to={`/?d=${key}`}
                      className="block px-1 text-left text-xs text-text-muted hover:text-accent-text hover:underline"
                    >
                      +{count - MAX_CHIPS} más
                    </Link>
                  )}
                </div>
              ) : (
                count > 0 && (
                  <Link
                    to={`/?d=${key}`}
                    aria-label={`${count} ${count === 1 ? 'tarea' : 'tareas'} el ${dayName}, ver el día`}
                    className="flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-sm hover:bg-surface-hover"
                  >
                    <span aria-hidden="true" className="flex gap-0.5">
                      {dayTasks.slice(0, MAX_CHIPS).map((t) => (
                        <span key={t.id} className="size-1.5 rounded-full" style={{ backgroundColor: t.color ?? DEFAULT_ENTITY_COLOR }} />
                      ))}
                    </span>
                    <span aria-hidden="true" className="text-xs tabular-nums text-text-muted">
                      {count}
                    </span>
                  </Link>
                )
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
