import { useState } from 'react'
import { addDays, addWeeks, format, startOfWeek } from 'date-fns'
import { es } from 'date-fns/locale'
import { useLiveQuery } from 'dexie-react-hooks'
import { dateKey } from '../../lib/dates'
import { getOrCreateSettings } from '../../db/repositories/settings'
import { readSetting } from '../../db/settingsDefaults'
import { PeriodNav } from './PeriodNav'
import { WeekGrid } from './WeekGrid'

export function WeekView() {
  const settings = useLiveQuery(() => getOrCreateSettings(), [])
  const weekStartsOn = readSetting(settings, 'weekStartsOn')
  // Offset in weeks from "this week", not a raw Date — so changing weekStartsOn (e.g. once settings
  // load) just shifts what "this week" resolves to on the next render, no effect/resync needed.
  const [weekOffset, setWeekOffset] = useState(0)
  const weekStart = startOfWeek(addWeeks(new Date(), weekOffset), { weekStartsOn })
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const isCurrentWeek = weekOffset === 0

  return (
    <div className="space-y-3">
      <PeriodNav
        label={`${format(days[0], 'd MMM', { locale: es })} – ${format(days[6], 'd MMM', { locale: es })}`}
        prevLabel="Semana anterior"
        nextLabel="Semana siguiente"
        onPrev={() => setWeekOffset((o) => o - 1)}
        onNext={() => setWeekOffset((o) => o + 1)}
        onToday={isCurrentWeek ? null : () => setWeekOffset(0)}
      />

      <WeekGrid key={dateKey(weekStart)} days={days} />
    </div>
  )
}
