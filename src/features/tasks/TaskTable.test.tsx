// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { db } from '../../db/schema'
import { createTask, getTask } from '../../db/repositories/tasks'
import { TaskTable } from './TaskTable'
import type { TaskView } from '../../db/types'

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear()
  })
})
afterEach(() => vi.unstubAllGlobals())

const view: TaskView = {
  name: 'Todas',
  filters: {} as TaskView['filters'],
  sortField: 'title',
  sortDir: 'asc',
  columns: [],
  sortKey: 0,
  createdAt: 0,
}

async function renderTable(narrow: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: narrow && query === '(max-width: 767px)',
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  const id = await createTask({ title: 'Escribir informe' })
  render(
    <TaskTable
      view={view}
      shownRows={[(await getTask(id))!]}
      totalRows={1}
      cursor={0}
      today="2026-11-19"
      projectsById={new Map()}
      tagsById={new Map()}
      selectedIds={new Set()}
      allSelected={false}
      someSelected={false}
      onToggleAll={() => {}}
      onToggleRow={() => {}}
      onSort={() => {}}
      onOpen={() => {}}
      onShowMore={() => {}}
    />,
  )
}

describe('TaskTable', () => {
  it('en pantalla estrecha pinta una lista de filas y no la tabla', async () => {
    await renderTable(true)
    expect(screen.getByRole('list')).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('desde md pinta la tabla', async () => {
    await renderTable(false)
    expect(screen.getByRole('table')).toBeTruthy()
    expect(screen.queryByRole('list')).toBeNull()
  })
})
