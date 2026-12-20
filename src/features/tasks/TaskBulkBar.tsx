import { Archive, FolderKanban, Tag as TagIcon, Trash2, X } from 'lucide-react'
import { Button, Card, Menu, MenuItem, MenuSeparator } from '../../design/primitives'
import { PRIORITY_NAMES } from '../../lib/priority'
import { addTagBulk, moveToProjectBulk, parkTasksBulk, setPriorityBulk, trashTasksBulk } from '../../db/repositories/tasks'
import { PriorityBars } from './PriorityBars'
import type { Project, Tag } from '../../db/types'

/** Barra de acciones sobre las filas seleccionadas. La selección vive en la página. */
export function TaskBulkBar({
  selectedIds,
  projects,
  tags,
  runBulk,
  clearSelection,
}: {
  selectedIds: Set<number>
  projects: Project[]
  tags: Tag[]
  runBulk: (fn: () => Promise<void>) => Promise<void>
  clearSelection: () => void
}) {
  return (
    <Card className="flex flex-wrap items-center gap-2 bg-bg-soft p-3" role="region" aria-label="Acciones en bloque">
      <span className="text-sm font-semibold text-text">{selectedIds.size} seleccionada{selectedIds.size === 1 ? '' : 's'}</span>
      <div className="h-4 w-px bg-border-strong" />

      <Menu
        trigger={(props) => (
          <Button {...props} variant="secondary" size="sm">
            Prioridad
          </Button>
        )}
      >
        {[1, 2, 3, 4].map((p) => (
          <MenuItem key={p} onSelect={() => runBulk(() => setPriorityBulk([...selectedIds], p))}>
            <span className="flex items-center gap-2"><PriorityBars p={p} />{PRIORITY_NAMES[p]}</span>
          </MenuItem>
        ))}
      </Menu>

      <Menu
        trigger={(props) => (
          <Button {...props} variant="secondary" size="sm">
            <FolderKanban size={12} strokeWidth={2} /> Proyecto
          </Button>
        )}
      >
        <MenuItem onSelect={() => runBulk(() => moveToProjectBulk([...selectedIds], undefined))}>Sin proyecto</MenuItem>
        {projects.length > 0 && <MenuSeparator />}
        {projects.map((p) => (
          <MenuItem key={p.id} onSelect={() => runBulk(() => moveToProjectBulk([...selectedIds], p.id))}>
            {p.name}
          </MenuItem>
        ))}
      </Menu>

      <Menu
        trigger={(props) => (
          <Button {...props} variant="secondary" size="sm">
            <TagIcon size={12} strokeWidth={2} /> Etiqueta
          </Button>
        )}
      >
        {tags.length === 0 && <p className="px-3 py-2 text-xs text-text-faint">Sin etiquetas todavía.</p>}
        {tags.map((t) => (
          <MenuItem key={t.id} onSelect={() => runBulk(() => addTagBulk([...selectedIds], t.id!))}>
            {t.name}
          </MenuItem>
        ))}
      </Menu>

      <Button variant="secondary" size="sm" onClick={() => runBulk(() => parkTasksBulk([...selectedIds]))}>
        <Archive size={12} strokeWidth={2} /> Aparcar
      </Button>

      <Button variant="danger" size="sm" onClick={() => runBulk(() => trashTasksBulk([...selectedIds]))}>
        <Trash2 size={12} strokeWidth={2} /> Eliminar
      </Button>

      <Button variant="ghost" size="sm" onClick={clearSelection} className="ml-auto">
        <X size={12} strokeWidth={2} /> Cancelar
      </Button>
    </Card>
  )
}
