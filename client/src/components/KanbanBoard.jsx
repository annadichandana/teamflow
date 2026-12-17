import { PriorityBadge } from "./StatusBadge.jsx";

export const taskColumns = [
  { id: "todo", title: "To do", color: "bg-slate-400" },
  { id: "in_progress", title: "In progress", color: "bg-blue-500" },
  { id: "in_review", title: "In review", color: "bg-violet-500" },
  { id: "done", title: "Done", color: "bg-emerald-500" },
];

function formatDueDate(value) {
  if (!value) return null;
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function TaskCard({ task, onMove, onOpen, canEditTask, readOnly }) {
  const canEdit = !readOnly && canEditTask(task);
  return (
    <article
      className="group rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-violet-200 hover:shadow-md"
      draggable={canEdit}
      onDragStart={(event) => {
        if (!canEdit) return;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", task.id);
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          className="text-left text-sm font-semibold leading-5 text-slate-800 hover:text-violet-700"
          onClick={() => onOpen(task)}
          type="button"
        >
          {task.title}
        </button>
        <span aria-hidden="true" className="cursor-grab text-slate-300 group-hover:text-slate-500">⋮⋮</span>
      </div>
      {task.description && (
        <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{task.description}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <PriorityBadge priority={task.priority} />
        {task.dueDate && (
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <svg aria-hidden="true" fill="none" height="13" viewBox="0 0 16 16" width="13">
              <rect height="11" rx="2" stroke="currentColor" strokeWidth="1.3" width="11" x="2.5" y="3.5" />
              <path d="M5 2v3m6-3v3M2.5 6.5h11" stroke="currentColor" strokeLinecap="round" strokeWidth="1.3" />
            </svg>
            {formatDueDate(task.dueDate)}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <div className="flex min-w-0 items-center gap-2">
          {task.assignee ? (
            <>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-700">
                {task.assignee.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="truncate text-xs text-slate-500">{task.assignee.name}</span>
            </>
          ) : (
            <span className="text-xs text-slate-400">Unassigned</span>
          )}
        </div>
        <label className="sr-only" htmlFor={`status-${task.id}`}>Move {task.title}</label>
        <select
          aria-label={`Move ${task.title}`}
          className="max-w-28 rounded-lg border-0 bg-slate-50 py-1 pl-2 pr-6 text-[11px] font-medium text-slate-600 focus:ring-2 focus:ring-violet-500"
          disabled={!canEdit}
          id={`status-${task.id}`}
          onChange={(event) => onMove(task, event.target.value)}
          value={task.status}
        >
          {taskColumns.map((column) => (
            <option key={column.id} value={column.id}>{column.title}</option>
          ))}
        </select>
      </div>
    </article>
  );
}

export default function KanbanBoard({
  tasks,
  onMove,
  onOpen,
  canEditTask = () => true,
  readOnly = false,
  emptyText = "No tasks here yet.",
}) {
  return (
    <div className="grid min-w-[980px] grid-cols-4 gap-4">
      {taskColumns.map((column) => {
        const columnTasks = tasks.filter((task) => task.status === column.id);
        return (
          <section
            aria-labelledby={`column-${column.id}`}
            className="min-h-96 rounded-2xl bg-slate-100/80 p-3"
            key={column.id}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const taskId = event.dataTransfer.getData("text/plain");
              const task = tasks.find((item) => item.id === taskId);
              if (task && task.status !== column.id && !readOnly && canEditTask(task)) {
                onMove(task, column.id);
              }
            }}
          >
            <header className="mb-3 flex items-center justify-between px-1 py-1">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700" id={`column-${column.id}`}>
                <span className={`h-2 w-2 rounded-full ${column.color}`} />
                {column.title}
                <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500">
                  {columnTasks.length}
                </span>
              </h2>
              {!readOnly && (
                <button
                aria-label={`Add task to ${column.title}`}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-white hover:text-violet-700"
                onClick={() => onOpen(null, column.id)}
                type="button"
                >
                  <span aria-hidden="true" className="text-lg leading-none">+</span>
                </button>
              )}
            </header>
            <div className="space-y-3">
              {columnTasks.length > 0 ? (
                columnTasks.map((task) => (
                  <TaskCard
                    canEditTask={canEditTask}
                    key={task.id}
                    onMove={onMove}
                    onOpen={onOpen}
                    readOnly={readOnly}
                    task={task}
                  />
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-slate-300 px-3 py-5 text-center text-xs text-slate-400">
                  {emptyText}
                </p>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
