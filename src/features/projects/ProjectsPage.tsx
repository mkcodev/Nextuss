import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Archive, FolderKanban, LayoutTemplate, Plus } from 'lucide-react'
import { Button, DropIndicator, EmptyState, Skeleton } from '../../design/primitives'
import { listAttributes } from '../../db/repositories/gamification'
import { archiveProject, listProjects, moveProjectBetween } from '../../db/repositories/projects'
import { useProjectFormStore } from './projectFormStore'
import { useTemplatePickerStore } from '../templates/templatePickerStore'
import { ProjectCard } from './ProjectCard'
import { useDragReorder } from '../../lib/useDragReorder'
import { reorderNeighbors, type DropPosition } from '../../lib/reorder'
import { cn } from '../../lib/cn'
import { useListNav } from '../../app/shortcuts/listNavStore'

const PROJECT_DRAG_MIME = 'application/x-nextuss-project'

export function ProjectsPage() {
  const [showArchived, setShowArchived] = useState(false)
  const allProjects = useLiveQuery(() => listProjects(showArchived), [showArchived])
  const activeProjects = allProjects?.filter((p) => !p.archived) ?? []
  const archivedProjects = allProjects?.filter((p) => p.archived) ?? []
  const attributes = useLiveQuery(() => listAttributes(), []) ?? []
  const openCreate = useProjectFormStore((s) => s.openCreate)
  const openTemplatePicker = useTemplatePickerStore((s) => s.openFor)
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const handleMove = (draggedId: number, targetId: number, position: DropPosition) => {
    const n = reorderNeighbors(activeProjects, (p) => p.id, draggedId, targetId, position)
    if (n) void moveProjectBetween(draggedId, n.before, n.after)
  }
  const dnd = useDragReorder({
    mime: PROJECT_DRAG_MIME,
    onMove: handleMove,
    ids: activeProjects.map((p) => p.id!),
    labelOf: (id) => activeProjects.find((p) => p.id === id)?.name ?? 'Proyecto',
  })

  // j/k/Enter/c como en Tareas y Hábitos (Fase 19): el cursor marca la tarjeta y Enter abre el proyecto.
  const navigate = useNavigate()
  const [cursor, setCursor] = useState(0)
  const cursorIndex = Math.min(cursor, Math.max(activeProjects.length - 1, 0))
  useListNav({
    onNext: () => setCursor(Math.min(cursorIndex + 1, Math.max(activeProjects.length - 1, 0))),
    onPrev: () => setCursor(Math.max(cursorIndex - 1, 0)),
    onActivate: () => {
      const p = activeProjects[cursorIndex]
      if (p) navigate(`/proyectos/${p.id}`)
    },
    onCreate: () => openCreate(),
  })

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6 lg:p-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text">Proyectos</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => setShowArchived((v) => !v)}>
            <Archive size={14} strokeWidth={2} /> {showArchived ? 'Ocultar archivados' : 'Ver archivados'}
          </Button>
          <Button variant="ghost" onClick={() => openTemplatePicker('project')}>
            <LayoutTemplate size={14} strokeWidth={2} /> Desde plantilla
          </Button>
          <Button onClick={() => openCreate()}>
            <Plus size={14} strokeWidth={2} /> Nuevo proyecto
          </Button>
        </div>
      </header>

      {allProjects === undefined && (
        <div className="space-y-2" aria-hidden="true">
          <Skeleton className="h-[78px] w-full" />
          <Skeleton className="h-[78px] w-full" />
          <Skeleton className="h-[78px] w-full" />
        </div>
      )}

      {allProjects !== undefined && activeProjects.length === 0 && (
        <EmptyState
          icon={FolderKanban}
          title="Todavía no has creado ningún proyecto"
          description="Agrupa tareas relacionadas y sigue su progreso de un vistazo."
          action={
            <Button onClick={() => openCreate()} className="text-xs">
              <Plus size={13} strokeWidth={2} /> Crear proyecto
            </Button>
          }
        />
      )}

      <div className="space-y-2">
        {activeProjects.map((project, i) => (
          <div
            key={project.id}
            {...dnd.rowProps(project.id!)}
            className={cn(
              'relative cursor-grab rounded-md transition-opacity active:cursor-grabbing',
              dnd.dragging(project.id!) && 'opacity-40',
              i === cursorIndex && activeProjects.length > 1 && 'ring-1 ring-border-strong',
            )}
          >
            <ProjectCard
              project={project}
              attribute={attributes.find((a) => a.id === project.attributeId)}
              expanded={expandedId === project.id}
              onToggleExpand={() => setExpandedId((id) => (id === project.id ? null : project.id!))}
            />
            <DropIndicator position={dnd.dropPosition(project.id!)} />
          </div>
        ))}
      </div>

      {showArchived && (
        <div className="space-y-2 border-t border-border pt-4">
          <h2 className="text-ui font-semibold text-text-muted">Archivados</h2>
          {archivedProjects.length === 0 && <p className="text-ui text-text-faint">No hay proyectos archivados.</p>}
          {archivedProjects.map((project) => (
            <div
              key={project.id}
              className="flex items-center justify-between gap-3 rounded-md border border-border bg-bg-soft px-3.5 py-2.5"
            >
              <span className="min-w-0 truncate text-ui text-text-muted">{project.name}</span>
              <Button variant="secondary" onClick={() => archiveProject(project.id!, false)} className="px-2.5 py-1 text-xs">
                Reactivar
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
