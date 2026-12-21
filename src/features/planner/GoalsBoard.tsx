import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ClipboardCheck } from 'lucide-react'
import { Button, Checkbox } from '../../design/primitives'
import { monthKey, weekKey } from '../../lib/dates'
import { listGoalsForPeriod } from '../../db/repositories/goals'
import { listAttributes } from '../../db/repositories/gamification'
import { PeriodNav } from './PeriodNav'
import { GoalSection } from './GoalSection'
import { NorthStarCallout } from './NorthStarCallout'
import { AttributePortfolio } from './AttributePortfolio'
import { formatPeriodLabel, parsePeriodKey, previousPeriodKey, nextPeriodKey } from '../../lib/periods'
import { useGoalFormStore } from './goalFormStore'
import { useWeeklyReviewStore } from './weeklyReviewStore'

export function GoalsBoard() {
  const [weekCursor, setWeekCursor] = useState(weekKey())
  const [showCompleted, setShowCompleted] = useState(false)
  const monthCursor = monthKey(parsePeriodKey('week', weekCursor))

  const monthGoals = useLiveQuery(() => listGoalsForPeriod('month', monthCursor), [monthCursor])
  const weekGoals = useLiveQuery(() => listGoalsForPeriod('week', weekCursor), [weekCursor])
  const attributes = useLiveQuery(() => listAttributes(), []) ?? []

  const visibleMonthGoals = monthGoals?.filter((g) => showCompleted || !g.done)
  const visibleWeekGoals = weekGoals?.filter((g) => g.parentGoalId == null && (showCompleted || !g.done))
  const allGoalsThisScope = [...(monthGoals ?? []), ...(weekGoals ?? [])]

  const openCreate = useGoalFormStore((s) => s.openCreate)
  const openReview = useWeeklyReviewStore((s) => s.openReview)

  const monthLabel = formatPeriodLabel('month', monthCursor)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-[14rem] flex-1 sm:flex-none">
          <p className="text-ui font-semibold text-text">{monthLabel}</p>
          <PeriodNav
            label={formatPeriodLabel('week', weekCursor)}
            prevLabel="Semana anterior"
            nextLabel="Semana siguiente"
            onPrev={() => setWeekCursor((k) => previousPeriodKey('week', k))}
            onNext={() => setWeekCursor((k) => nextPeriodKey('week', k))}
            onToday={weekCursor !== weekKey() ? () => setWeekCursor(weekKey()) : null}
          />
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            label="Mostrar completados"
            className="text-xs text-text-muted"
          />
          <Button variant="secondary" onClick={() => openReview(weekKey())} className="text-xs max-md:h-11">
            <ClipboardCheck size={14} /> Revisión semanal
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <NorthStarCallout period="month" periodKey={monthCursor} />
        <NorthStarCallout period="week" periodKey={weekCursor} />
      </div>

      <AttributePortfolio goals={allGoalsThisScope} attributes={attributes} />

      <GoalSection
        title="Objetivos del mes"
        emptyLabel="Sin objetivos de mes todavía."
        goals={visibleMonthGoals}
        onCreate={() => openCreate({ period: 'month', periodKey: monthCursor })}
      />

      <GoalSection
        title="Objetivos sueltos de la semana"
        emptyLabel="Sin objetivos sueltos esta semana."
        goals={visibleWeekGoals}
        onCreate={() => openCreate({ period: 'week', periodKey: weekCursor })}
        twoColOnWide
      />
    </div>
  )
}
