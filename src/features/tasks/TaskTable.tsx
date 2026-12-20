import { ArrowDown, ArrowUp } from "lucide-react";
import { Button, Checkbox, Kbd } from "../../design/primitives";
import { useMediaQuery } from "../../lib/useMediaQuery";
import { TaskRow } from "./TaskRow";
import { TaskViewRow } from "./TaskViewRow";
import { COLUMN_LABELS, ROWS_PAGE_SIZE } from "./taskViewLabels";
import type { Task, TaskSortField, TaskView } from "../../db/types";

function SortIcon({ dir }: { dir: "asc" | "desc" }) {
  return dir === "desc" ? (
    <ArrowDown size={11} strokeWidth={2} />
  ) : (
    <ArrowUp size={11} strokeWidth={2} />
  );
}

/** Tabla de tareas de una vista: cabecera con orden, filas, «Mostrar más» y ayuda de teclado. */
export function TaskTable({
  view,
  shownRows,
  totalRows,
  cursor,
  today,
  projectsById,
  tagsById,
  selectedIds,
  allSelected,
  someSelected,
  onToggleAll,
  onToggleRow,
  onSort,
  onOpen,
  onShowMore,
}: {
  view: TaskView;
  shownRows: Task[];
  totalRows: number;
  cursor: number;
  today: string;
  projectsById: Map<number, { name: string; color: string }>;
  tagsById: Map<number, { id?: number; name: string }>;
  selectedIds: Set<number>;
  allSelected: boolean;
  someSelected: boolean;
  onToggleAll: () => void;
  onToggleRow: (index: number, task: Task, shiftKey: boolean) => void;
  onSort: (field: TaskSortField) => void;
  onOpen: (task: Task) => void;
  onShowMore: () => void;
}) {
  const ariaSort = (field: string) =>
    view.sortField !== field
      ? "none"
      : view.sortDir === "asc"
        ? "ascending"
        : "descending";

  const narrow = useMediaQuery("(max-width: 767px)");

  return (
    <div className="overflow-hidden rounded-md border border-border bg-surface">
      {narrow ? (
        <div>
          <div className="flex min-h-11 items-center gap-2.5 border-b border-border bg-bg-soft px-4 text-ui text-text-muted">
            <Checkbox
              checked={allSelected}
              indeterminate={someSelected && !allSelected}
              onChange={onToggleAll}
              aria-label="Seleccionar todas"
            />
            <span aria-hidden="true">Seleccionar todas</span>
          </div>
          <ul className="flex flex-col gap-1.5 p-1.5">
            {shownRows.map((task, index) => (
              <li key={task.id}>
                <TaskRow
                  task={task}
                  active={index === cursor}
                  onOpen={() => onOpen(task)}
                  leading={
                    <Checkbox
                      checked={task.id != null && selectedIds.has(task.id)}
                      onChange={() => {}}
                      onClick={(e) => onToggleRow(index, task, e.shiftKey)}
                      aria-label={`Seleccionar "${task.title}"`}
                    />
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-ui">
            <thead>
              <tr className="h-9 border-b border-border bg-bg-soft text-left text-ui text-text-muted">
                <th className="w-8 px-4 py-2">
                  <Checkbox
                    checked={allSelected}
                    indeterminate={someSelected && !allSelected}
                    onChange={onToggleAll}
                    aria-label="Seleccionar todas"
                  />
                </th>
                <th
                  className="px-3 py-2 font-medium"
                  aria-sort={ariaSort("title")}
                >
                  <button
                    type="button"
                    onClick={() => onSort("title")}
                    className="flex items-center gap-1"
                  >
                    Título{" "}
                    {view.sortField === "title" && (
                      <SortIcon dir={view.sortDir} />
                    )}
                  </button>
                </th>
                {view.columns.map((col) => {
                  const sortable =
                    col === "priority" ||
                    col === "scheduledDate" ||
                    col === "dueDate" ||
                    col === "estimateMin";
                  return (
                    <th
                      key={col}
                      className="px-3 py-2 font-medium"
                      aria-sort={sortable ? ariaSort(col) : undefined}
                    >
                      {sortable ? (
                        <button
                          type="button"
                          onClick={() => onSort(col as TaskSortField)}
                          className="flex items-center gap-1"
                        >
                          {COLUMN_LABELS[col]}
                          {view.sortField === col && (
                            <SortIcon dir={view.sortDir} />
                          )}
                        </button>
                      ) : (
                        COLUMN_LABELS[col]
                      )}
                    </th>
                  );
                })}
                <th className="px-3 py-2">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shownRows.map((task, index) => (
                <TaskViewRow
                  key={task.id}
                  active={index === cursor}
                  today={today}
                  task={task}
                  columns={view.columns}
                  project={
                    task.projectId
                      ? projectsById.get(task.projectId)
                      : undefined
                  }
                  taskTags={task.tagIds
                    .map((id) => tagsById.get(id))
                    .filter((t): t is NonNullable<typeof t> => !!t)}
                  onOpen={() => onOpen(task)}
                  selected={task.id != null && selectedIds.has(task.id)}
                  onToggleChecked={(shiftKey) =>
                    onToggleRow(index, task, shiftKey)
                  }
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {totalRows > shownRows.length && (
        <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-text-muted">
          <span>
            Mostrando {shownRows.length} de {totalRows}
          </span>
          <Button
            variant="ghost"
            onClick={onShowMore}
            className="px-2 py-1 text-xs"
          >
            Mostrar {Math.min(ROWS_PAGE_SIZE, totalRows - shownRows.length)} más
          </Button>
        </div>
      )}
      <div
        aria-hidden="true"
        className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border bg-bg-soft px-4 py-2 text-xs text-text-muted"
      >
        <span>
          <Kbd>j</Kbd> <Kbd>k</Kbd> moverse
        </span>
        <span>
          <Kbd>Enter</Kbd> abrir
        </span>
        <span>
          <Kbd>c</Kbd> nueva tarea
        </span>
        <span>
          <Kbd>Mayús</Kbd> + clic: seleccionar varias
        </span>
      </div>
    </div>
  );
}
