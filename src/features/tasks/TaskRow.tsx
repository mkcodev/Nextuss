import { useRef, type ReactNode } from "react";
import { Check } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import { Celebration } from "../../design/primitives";
import { PRESET, motionFor } from "../../design/motion";
import { cn } from "../../lib/cn";
import { PRIORITY_NAMES } from "../../lib/priority";
import { useMediaQuery } from "../../lib/useMediaQuery";
import { PriorityBars } from "./PriorityBars";
import { TaskCheck } from "./TaskCheck";
import { TaskQuickMenu } from "./TaskQuickMenu";
import { shouldCompleteSwipe } from "./swipe";
import { useCelebratedToggle } from "./useCelebratedToggle";
import type { Task } from "../../db/types";

/** Gesto táctil en pantallas estrechas; en escritorio no existe. */
const SWIPE_QUERY = "(max-width: 767px) and (pointer: coarse)";

/** Fila de tarea en lista (Línea): completar, prioridad, título y menú. En móvil se desliza a la
 *  derecha para completar o reabrir (más de la mitad del ancho, o rápido); el círculo sigue ahí, así
 *  que el gesto nunca es la única vía. La tabla de Tareas usa las mismas piezas en celdas. */
export function TaskRow({
  task,
  onOpen,
  className,
  leading,
  active,
}: {
  task: Task;
  onOpen: () => void;
  className?: string;
  /** Control previo al círculo (la casilla de selección en Tareas). */
  leading?: ReactNode;
  /** Cursor de teclado (j/k) en Tareas. */
  active?: boolean;
}) {
  const done = task.status === "done";
  const { play, toggle } = useCelebratedToggle();
  const reduceMotion = useReducedMotion();
  const swipeable = useMediaQuery(SWIPE_QUERY);
  const rowRef = useRef<HTMLDivElement>(null);
  return (
    <div
      data-active={active || undefined}
      className={cn(
        "relative overflow-hidden rounded-md border border-border bg-bg-soft",
        active && "shadow-[inset_2px_0_0_var(--color-accent)]",
        className,
      )}
    >
      {swipeable && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center gap-1.5 pl-4 text-ui font-medium text-accent"
        >
          <Check size={14} strokeWidth={2.5} />
          {done ? "Reabrir" : "Completar"}
        </div>
      )}
      <m.div
        ref={rowRef}
        drag={swipeable ? "x" : false}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 10_000 }}
        dragElastic={PRESET.swipe.dragElastic}
        dragSnapToOrigin
        transition={motionFor(reduceMotion, PRESET.swipe.transition)}
        style={swipeable ? { touchAction: "pan-y" } : undefined}
        onDragEnd={(_event, info) => {
          if (
            shouldCompleteSwipe(
              info.offset.x,
              info.velocity.x,
              rowRef.current?.offsetWidth ?? 0,
            )
          )
            void toggle(task);
        }}
        className="relative flex min-h-row items-center gap-2.5 bg-surface px-3 text-ui hover:bg-surface-hover max-md:min-h-11"
      >
        {leading}
        <TaskCheck
          done={done}
          title={task.title}
          onToggle={() => void toggle(task)}
        />
        {task.priority && (
          <span
            className="flex shrink-0 items-center"
            title={PRIORITY_NAMES[task.priority]}
          >
            <PriorityBars p={task.priority} />
            <span className="sr-only">{PRIORITY_NAMES[task.priority]}</span>
          </span>
        )}
        <button
          type="button"
          onClick={onOpen}
          className={cn(
            "min-w-0 flex-1 truncate py-1.5 text-left hover:underline hover:underline-offset-4",
            done ? "text-text-muted line-through" : "text-text",
          )}
        >
          {task.title}
        </button>
        <TaskQuickMenu task={task} />
        <Celebration play={play} />
      </m.div>
    </div>
  );
}
