import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { format, isSameDay } from 'date-fns'
import { es } from 'date-fns/locale'
import { AlertTriangle } from 'lucide-react'
import { db } from '../../db/schema'
import { readSetting } from '../../db/settingsDefaults'
import { cn } from '../../lib/cn'
import { useMediaQuery } from '../../lib/useMediaQuery'
import { dateKey, minutesToTime, timeToMinutes } from '../../lib/dates'
import { getTasksForRange, scheduleTaskWithUndo } from '../../db/repositories/tasks'
import { DayColumn } from './DayColumn'
import { HOUR_HEIGHT } from './constants'
import type { TaskBlockCommit } from './TaskBlock'
import type { Task } from '../../db/types'

const EMPTY_TASKS: Task[] = []

export function WeekGrid({ days }: { days: Date[] }) {
  const settings = useLiveQuery(() => db.settings.get(1), [])
  const dayStartHour = readSetting(settings, 'dayStartHour')
  const dayEndHour = readSetting(settings, 'dayEndHour')
  const dayStartMin = dayStartHour * 60
  const dayEndMin = dayEndHour * 60
  const availableMin = dayEndMin - dayStartMin

  const startKey = dateKey(days[0])
  const endKey = dateKey(days[6])
  const tasks = useLiveQuery(() => getTasksForRange(startKey, endKey), [startKey, endKey])

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>()
    for (const t of tasks ?? []) {
      if (!t.scheduledDate) continue
      const list = map.get(t.scheduledDate)
      if (list) list.push(t)
      else map.set(t.scheduledDate, [t])
    }
    return map
  }, [tasks])

  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  const isMobile = useMediaQuery('(max-width: 767px)')
  const todayIndex = days.findIndex((d) => isSameDay(d, now))
  // Día elegido en la tira móvil: hoy si cae en esta semana, si no el primero. La rejilla se remonta
  // al cambiar de semana (key en WeekView), así que la elección no sobrevive a otra semana.
  const [picked, setPicked] = useState<number | null>(null)
  const selected = picked ?? (todayIndex >= 0 ? todayIndex : 0)

  const columnsRef = useRef<HTMLDivElement>(null)
  const [columnWidth, setColumnWidth] = useState(0)
  useLayoutEffect(() => {
    const el = columnsRef.current
    if (!el) return
    // Seed synchronously instead of waiting for the observer's first async callback — that first
    // delivery can lag a frame or more behind mount, during which horizontal (day-to-day) dragging
    // would silently be disabled.
    setColumnWidth(el.getBoundingClientRect().width / 7)
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0
      setColumnWidth(width / 7)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [isMobile])

  const hours = Array.from({ length: dayEndHour - dayStartHour + 1 }, (_, i) => dayStartHour + i)
  const height = (dayEndHour - dayStartHour) * HOUR_HEIGHT

  const handleCommit = useCallback(
    ({ taskId, dayOffset, startMin, endMin }: TaskBlockCommit) => {
      const date = dateKey(days[dayOffset])
      void scheduleTaskWithUndo(taskId, date, minutesToTime(startMin), minutesToTime(endMin))
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [days.map(dateKey).join(',')],
  )

  const overCapacityByKey = (key: string) => {
    const scheduledMin = (tasksByDate.get(key) ?? EMPTY_TASKS)
      .filter((t) => t.status !== 'done' && t.scheduledStart && t.scheduledEnd)
      .reduce((sum, t) => sum + (timeToMinutes(t.scheduledEnd!) - timeToMinutes(t.scheduledStart!)), 0)
    return scheduledMin > availableMin
  }

  const hourAxis = (
    <div className="relative w-12 shrink-0" style={{ height }}>
      {hours.map((h, i) => (
        <span
          key={h}
          className="absolute right-2 -top-2 font-mono text-xs text-text-faint"
          style={{ top: i * HOUR_HEIGHT }}
        >
          {String(h).padStart(2, '0')}:00
        </span>
      ))}
    </div>
  )

  if (isMobile) {
    const key = dateKey(days[selected])
    return (
      <div className="space-y-2">
        <div role="group" aria-label="Día de la semana" className="grid grid-cols-7 gap-1">
          {days.map((d, i) => {
            const today = i === todayIndex
            const on = i === selected
            const over = overCapacityByKey(dateKey(d))
            return (
              <button
                key={dateKey(d)}
                type="button"
                aria-pressed={on}
                aria-current={today ? 'date' : undefined}
                aria-label={`${format(d, "EEEE d 'de' MMMM", { locale: es })}${today ? ', hoy' : ''}${over ? ', sobrecargado' : ''}`}
                onClick={() => setPicked(i)}
                className={cn(
                  'flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-md border text-xs transition-colors',
                  on ? 'border-accent bg-accent-soft text-accent-text' : 'border-border text-text-muted hover:bg-surface-hover',
                )}
              >
                <span className="capitalize">{format(d, 'EEE', { locale: es })}</span>
                <span className="flex items-center gap-0.5 tabular-nums font-semibold">
                  {format(d, 'd')}
                  {today && <span aria-hidden="true" className="size-1 rounded-full bg-accent" />}
                  {over && <AlertTriangle size={10} strokeWidth={2} aria-hidden="true" className="text-warning" />}
                </span>
              </button>
            )
          })}
        </div>
        <div className="flex">
          {hourAxis}
          <div className="flex-1 rounded-lg border border-border">
            <DayColumn
              key={key}
              date={key}
              dayStartHour={dayStartHour}
              dayEndHour={dayEndHour}
              tasks={tasksByDate.get(key) ?? EMPTY_TASKS}
              columnWidth={null}
              columnCount={1}
              dayOffset={selected}
              showNow={selected === todayIndex}
              now={now}
              onCommit={handleCommit}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      <div className="flex">
        <div className="w-12 shrink-0" />
        <div className="grid flex-1 grid-cols-7">
          {days.map((d) => {
            const key = dateKey(d)
            const today = isSameDay(d, now)
            const overCapacity = overCapacityByKey(key)
            return (
              <div
                key={key}
                aria-current={today ? 'date' : undefined}
                className="flex flex-col items-center gap-0.5 px-1 pb-2 text-center"
              >
                <p className={cn('capitalize', today ? 'text-ui font-semibold text-accent-text' : 'text-xs text-text-muted')}>
                  {format(d, 'EEE', { locale: es })}
                </p>
                <p className={cn('flex items-center gap-1 tabular-nums', today ? 'text-ui font-semibold text-accent-text' : 'text-xs text-text-faint')}>
                  {today && <span aria-hidden="true" className="size-1 rounded-full bg-accent" />}
                  {format(d, 'd')}
                  {today && <span className="sr-only">, hoy</span>}
                </p>
                {overCapacity && (
                  <span title="Sobrecargado" className="flex items-center gap-1 text-xs text-warning">
                    <AlertTriangle size={11} strokeWidth={2} aria-hidden="true" />
                    <span className="sr-only">Sobrecargado</span>
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex">
        {hourAxis}
        <div
          ref={columnsRef}
          className="grid flex-1 grid-cols-7 divide-x divide-border rounded-lg border border-border"
        >
          {days.map((d, i) => {
            const key = dateKey(d)
            return (
              <DayColumn
                key={key}
                date={key}
                dayStartHour={dayStartHour}
                dayEndHour={dayEndHour}
                tasks={tasksByDate.get(key) ?? EMPTY_TASKS}
                columnWidth={columnWidth > 0 ? columnWidth : null}
                columnCount={7}
                dayOffset={i}
                showNow={isSameDay(d, now)}
                now={now}
                onCommit={handleCommit}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}
