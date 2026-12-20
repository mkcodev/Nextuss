import { useEffect, useId, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react'
import { db } from '../../db/schema'
import { readSetting } from '../../db/settingsDefaults'
import { getTasksForDate, scheduleTaskWithUndo } from '../../db/repositories/tasks'
import { minutesToTime, timeToMinutes, todayKey } from '../../lib/dates'
import { cn } from '../../lib/cn'
import { Button } from '../../design/primitives'
import { DayColumn } from './DayColumn'
import { HOUR_HEIGHT } from './constants'
import { compactWindow, overlapsWindow } from './timelineWindow'
import type { TaskBlockCommit } from './TaskBlock'

const pad = (h: number) => `${String(h).padStart(2, '0')}:00`

/** Línea de tiempo del día. Por defecto es compacta (5 horas alrededor de ahora, o de la primera tarea
 *  con hora en otros días) y un botón la expande al horario completo. No recuerda la elección. */
export function Timeline({ date }: { date: string }) {
  const settings = useLiveQuery(() => db.settings.get(1), [])
  const dayStartHour = readSetting(settings, 'dayStartHour')
  const dayEndHour = readSetting(settings, 'dayEndHour')
  const tasks = useLiveQuery(() => getTasksForDate(date), [date]) ?? []
  const [now, setNow] = useState(() => new Date())
  const [expanded, setExpanded] = useState(false)
  const gridId = useId()

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])

  const isToday = date === todayKey()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const firstStartMin = useMemo(() => {
    const starts = tasks.filter((t) => t.scheduledStart && t.scheduledEnd).map((t) => timeToMinutes(t.scheduledStart!))
    return starts.length ? Math.min(...starts) : null
  }, [tasks])

  const compact = compactWindow(dayStartHour, dayEndHour, isToday ? nowMin : firstStartMin)
  const canCollapse = compact.startHour > dayStartHour || compact.endHour < dayEndHour
  const compacted = canCollapse && !expanded
  const win = compacted ? compact : { startHour: dayStartHour, endHour: dayEndHour }

  const scheduled = tasks.filter((t) => t.scheduledStart && t.scheduledEnd)
  const visible = compacted
    ? scheduled.filter((t) => overlapsWindow(timeToMinutes(t.scheduledStart!), timeToMinutes(t.scheduledEnd!), win))
    : tasks
  const hiddenCount = scheduled.length - scheduled.filter((t) => visible.includes(t)).length

  const hours = Array.from({ length: win.endHour - win.startHour + 1 }, (_, i) => win.startHour + i)
  const height = (win.endHour - win.startHour) * HOUR_HEIGHT

  const handleCommit = ({ taskId, startMin, endMin }: TaskBlockCommit) => {
    void scheduleTaskWithUndo(taskId, date, minutesToTime(startMin), minutesToTime(endMin))
  }

  return (
    <div>
      {canCollapse && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-xs tabular-nums text-text-muted">
            {pad(win.startHour)}–{pad(win.endHour)}
            {compacted && hiddenCount > 0 && ` · ${hiddenCount} fuera de la franja`}
          </span>
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={!compacted}
            aria-controls={gridId}
            onClick={() => setExpanded(!expanded)}
            className="max-md:min-h-11"
          >
            {compacted ? (
              <>
                <ChevronsUpDown size={14} strokeWidth={2} aria-hidden="true" /> Ver día completo
              </>
            ) : (
              <>
                <ChevronsDownUp size={14} strokeWidth={2} aria-hidden="true" /> Solo las próximas horas
              </>
            )}
          </Button>
        </div>
      )}
      <div id={gridId} className="flex">
        <div className="relative shrink-0" style={{ width: 48, height }}>
          {hours.map((h, i) => (
            <span
              key={h}
              className="absolute right-2 -top-2 text-xs tabular-nums text-text-faint"
              style={{ top: i * HOUR_HEIGHT }}
            >
              {pad(h)}
            </span>
          ))}
        </div>
        <div className={cn('flex-1 rounded-lg border border-border', compacted && 'overflow-hidden')}>
          <DayColumn
            date={date}
            dayStartHour={win.startHour}
            dayEndHour={win.endHour}
            tasks={visible}
            columnWidth={null}
            columnCount={1}
            dayOffset={0}
            showNow={isToday}
            now={now}
            onCommit={handleCommit}
          />
        </div>
      </div>
    </div>
  )
}
