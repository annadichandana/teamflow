import { useState } from "react";
import Modal from "./Modal.jsx";
import { taskColumns } from "./KanbanBoard.jsx";

const priorities = ["low", "medium", "high"];

function dateInputValue(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

export default function TaskEditor({ project, task, initialStatus, onClose, onSave, onDelete, readOnly = false }) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState(task?.status ?? initialStatus ?? "todo");
  const [priority, setPriority] = useState(task?.priority ?? "medium");
  const [assignee, setAssignee] = useState(task?.assignee?.id ?? "");
  const [dueDate, setDueDate] = useState(dateInputValue(task?.dueDate));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const people = [project.owner, ...(project.members ?? []).map((member) => member.user)];

  async function handleSubmit(event) {
    event.preventDefault();
    if (readOnly) return;
    setSaving(true);
    setError("");
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        assignee: assignee || null,
        dueDate: dueDate ? new Date(`${dueDate}T23:59:59.000Z`).toISOString() : null,
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (readOnly || !window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    setSaving(true);
    setError("");
    try {
      await onDelete(task);
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  }

  return (
    <Modal onClose={onClose} title={task ? (readOnly ? "Task details" : "Edit task") : "Create task"}>
      <form className="space-y-5" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Task title</span>
          <input
            autoFocus
            className="form-input"
            disabled={readOnly}
            maxLength={160}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What needs to get done?"
            required
            value={title}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Description</span>
          <textarea
            className="form-input min-h-28 resize-y"
            disabled={readOnly}
            maxLength={10000}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add context or acceptance notes"
            rows={4}
            value={description}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Status</span>
            <select className="form-input" disabled={readOnly} onChange={(event) => setStatus(event.target.value)} value={status}>
              {taskColumns.map((column) => (
                <option key={column.id} value={column.id}>{column.title}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Priority</span>
            <select className="form-input capitalize" disabled={readOnly} onChange={(event) => setPriority(event.target.value)} value={priority}>
              {priorities.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Assignee</span>
            <select className="form-input" disabled={readOnly} onChange={(event) => setAssignee(event.target.value)} value={assignee}>
              <option value="">Unassigned</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>{person.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Due date</span>
            <input
              className="form-input"
              disabled={readOnly}
              onChange={(event) => setDueDate(event.target.value)}
              type="date"
              value={dueDate}
            />
          </label>
        </div>
        {task && (
          <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500">
            Created by {task.createdBy?.name ?? "a project member"} · Updated{" "}
            {new Date(task.updatedAt).toLocaleString()}
          </div>
        )}
        {error && <p className="text-sm text-rose-600" role="alert">{error}</p>}
        <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row">
          {task && !readOnly ? (
            <button
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
              disabled={saving}
              onClick={handleDelete}
              type="button"
            >
              Delete task
            </button>
          ) : <span />}
          <div className="flex justify-end gap-3">
            <button className="button-secondary" disabled={saving} onClick={onClose} type="button">Cancel</button>
            {!readOnly && (
              <button className="button-primary" disabled={saving || !title.trim()} type="submit">
                {saving ? "Saving..." : task ? "Save changes" : "Create task"}
              </button>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
