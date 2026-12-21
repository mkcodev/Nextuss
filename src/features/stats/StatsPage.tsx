import { useSearchParams } from 'react-router-dom'
import { SegmentedControl } from '../../design/primitives'
import { STATS_RANGE_OPTIONS, type StatsRange } from './range'
import { ResumenTab } from './tabs/ResumenTab'
import { HabitosTab } from './tabs/HabitosTab'
import { TiempoTab } from './tabs/TiempoTab'
import { InsightsTab } from './tabs/InsightsTab'
import { InformesTab } from './tabs/InformesTab'

type Tab = 'resumen' | 'habitos' | 'tiempo' | 'insights' | 'informes'
const TABS: { value: Tab; label: string }[] = [
  { value: 'resumen', label: 'Resumen' },
  { value: 'habitos', label: 'Hábitos' },
  { value: 'tiempo', label: 'Tiempo' },
  { value: 'insights', label: 'Insights' },
  { value: 'informes', label: 'Informes' },
]

export function StatsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const tab: Tab = TABS.some((t) => t.value === tabParam) ? (tabParam as Tab) : 'resumen'
  const rangeParam = searchParams.get('range')
  const range: StatsRange = STATS_RANGE_OPTIONS.some((r) => r.value === rangeParam) ? (rangeParam as StatsRange) : '30d'

  const setTab = (t: Tab) => {
    const next = new URLSearchParams(searchParams)
    if (t === 'resumen') next.delete('tab')
    else next.set('tab', t)
    setSearchParams(next, { replace: true })
  }

  const setRange = (r: StatsRange) => {
    const next = new URLSearchParams(searchParams)
    if (r === '30d') next.delete('range')
    else next.set('range', r)
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6 lg:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text">Cómo te ha ido</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tab !== 'informes' && <SegmentedControl options={STATS_RANGE_OPTIONS} value={range} onChange={setRange} label="Rango de fechas" touch />}
          <SegmentedControl
            options={TABS}
            value={tab}
            onChange={setTab}
            label="Sección de estadísticas"
            size="md"
            semantics="tabs"
            touch
            className="max-w-full max-md:grid max-md:w-full max-md:grid-cols-3 max-md:[&>button]:justify-center"
          />
        </div>
      </header>

      {tab === 'resumen' && <ResumenTab range={range} />}
      {tab === 'habitos' && <HabitosTab range={range} />}
      {tab === 'tiempo' && <TiempoTab range={range} />}
      {tab === 'insights' && <InsightsTab range={range} />}
      {tab === 'informes' && <InformesTab />}
    </div>
  )
}
