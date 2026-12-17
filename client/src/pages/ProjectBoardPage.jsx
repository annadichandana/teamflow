import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../api/http.js";
import KanbanBoard from "../components/KanbanBoard.jsx";
import Modal from "../components/Modal.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";
import TaskEditor from "../components/TaskEditor.jsx";

function formatDate(value) {
  if (!value) return "No target date";
  return new Date(value).toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function ProjectOverview({ project, tasks, onOpenBoard, onEdit, onManageMembers, canManageProject }) {
  const completed = tasks.filter((task) => task.status === "done").length;
  const overdue = tasks.filter(
    (task) => task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "done",
  ).length;
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-3">
            <p className="text-sm font-medium text-slate-500">Projects / Overview</p>
            <StatusBadge status={project.status} />
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{project.name}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            {project.description || "This project is ready for its first task."}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {canManageProject && (
            <button className="button-secondary" onClick={onEdit} type="button">Edit details</button>
          )}
          <button className="button-primary" onClick={onOpenBoard} type="button">
            Open Kanban board
            <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 16 16" width="16">
              <path d="M3.3 8h9.4m-3.8-3.8L12.7 8l-3.8 3.8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
            </svg>
          </button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total tasks", value: tasks.length, tone: "text-slate-950", detail: "Across this project" },
          { label: "Completed", value: completed, tone: "text-emerald-700", detail: `${progress}% of all tasks` },
          { label: "In progress", value: tasks.filter((task) => task.status === "in_progress").length, tone: "text-blue-700", detail: "Currently moving" },
          { label: "Overdue", value: overdue, tone: overdue ? "text-rose-700" : "text-slate-950", detail: "Needs attention" },
        ].map((metric) => (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={metric.label}>
            <p className="text-sm font-medium text-slate-500">{metric.label}</p>
            <p className={`mt-3 text-3xl font-semibold tracking-tight ${metric.tone}`}>{metric.value}</p>
            <p className="mt-1 text-xs text-slate-400">{metric.detail}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">Progress</h2>
              <p className="mt-1 text-sm text-slate-500">Completed work across the project</p>
            </div>
            <span className="text-2xl font-semibold text-slate-900">{progress}%</span>
          </div>
          <div className="mt-6 h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-violet-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <div className="mt-3 flex justify-between text-xs text-slate-400">
            <span>{completed} completed</span>
            <span>{tasks.length - completed} remaining</span>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">Project details</h2>
          <div className="mt-5 space-y-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Target date</span>
              <span className="font-medium text-slate-700">{formatDate(project.dueDate)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Project owner</span>
              <span className="font-medium text-slate-700">{project.owner.name}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Team members</span>
              <span className="font-medium text-slate-700">{project.members.length + 1}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Your team</h2>
            <p className="mt-1 text-sm text-slate-500">People collaborating on this project</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {project.members.length + 1} people
          </span>
        </div>
        {canManageProject && (
          <button
            className="mt-4 text-sm font-semibold text-violet-700 hover:text-violet-800"
            onClick={onManageMembers}
            type="button"
          >
            Manage members
          </button>
        )}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[{ ...project.owner, role: "Owner" }, ...project.members.map((member) => ({ ...member.user, role: member.role }))].map((person) => (
            <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3" key={person.id}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
                {person.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-slate-800">{person.name}</span>
                <span className="block truncate text-xs text-slate-500">{person.email}</span>
              </span>
              <span className="text-xs capitalize text-slate-400">{person.role}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function MembersEditor({ project, onClose, onProjectChange }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function addMember(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = await apiRequest(`/projects/${project.id}/members`, {
        method: "POST",
        body: { email: email.trim(), role },
      });
      onProjectChange({
        ...project,
        members: [...project.members, payload.data],
      });
      setEmail("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateRole(member, nextRole) {
    setError("");
    try {
      await apiRequest(`/projects/${project.id}/members/${member.user.id}`, {
        method: "PATCH",
        body: { role: nextRole },
      });
      onProjectChange({
        ...project,
        members: project.members.map((entry) => (
          entry.user.id === member.user.id ? { ...entry, role: nextRole } : entry
        )),
      });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeMember(member) {
    if (!window.confirm(`Remove ${member.user.name} from this project?`)) return;
    setError("");
    try {
      await apiRequest(`/projects/${project.id}/members/${member.user.id}`, { method: "DELETE" });
      onProjectChange({
        ...project,
        members: project.members.filter((entry) => entry.user.id !== member.user.id),
      });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <Modal onClose={onClose} title="Manage project members">
      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={addMember}>
        <label className="sr-only" htmlFor="member-email">Member email</label>
        <input
          className="form-input flex-1"
          id="member-email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="name@company.com"
          required
          type="email"
          value={email}
        />
        <label className="sr-only" htmlFor="member-role">Member role</label>
        <select className="form-input sm:w-32" id="member-role" onChange={(event) => setRole(event.target.value)} value={role}>
          <option value="member">Member</option>
          <option value="admin">Admin</option>
        </select>
        <button className="button-primary" disabled={saving} type="submit">
          {saving ? "Adding..." : "Add"}
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-rose-600" role="alert">{error}</p>}
      <div className="mt-6 divide-y divide-slate-100">
        <div className="flex items-center justify-between py-3">
          <span className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
              {project.owner.name.slice(0, 1).toUpperCase()}
            </span>
            <span>
              <span className="block text-sm font-medium text-slate-800">{project.owner.name}</span>
              <span className="block text-xs text-slate-500">{project.owner.email}</span>
            </span>
          </span>
          <span className="text-xs font-medium text-slate-500">Owner</span>
        </div>
        {project.members.map((member) => (
          <div className="flex items-center justify-between gap-4 py-3" key={member.user.id}>
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                {member.user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-slate-800">{member.user.name}</span>
                <span className="block truncate text-xs text-slate-500">{member.user.email}</span>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <label className="sr-only" htmlFor={`role-${member.user.id}`}>Role for {member.user.name}</label>
              <select
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700"
                id={`role-${member.user.id}`}
                onChange={(event) => updateRole(member, event.target.value)}
                value={member.role}
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <button
                aria-label={`Remove ${member.user.name}`}
                className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                onClick={() => removeMember(member)}
                type="button"
              >
                Remove
              </button>
            </span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-end border-t border-slate-100 pt-4">
        <button className="button-secondary" onClick={onClose} type="button">Done</button>
      </div>
    </Modal>
  );
}

function ProjectEditor({ project, onClose, onSave }) {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description ?? "");
  const [dueDate, setDueDate] = useState(project.dueDate ? new Date(project.dueDate).toISOString().slice(0, 10) : "");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      await onSave({
        name: name.trim(),
        description: description.trim(),
        dueDate: dueDate ? new Date(`${dueDate}T23:59:59.000Z`).toISOString() : null,
      });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <Modal onClose={onClose} title="Edit project details">
      <form className="space-y-5" onSubmit={submit}>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Project name</span>
          <input className="form-input" maxLength={120} onChange={(event) => setName(event.target.value)} required value={name} />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Description</span>
          <textarea className="form-input min-h-28 resize-y" maxLength={5000} onChange={(event) => setDescription(event.target.value)} rows={4} value={description} />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Target date</span>
          <input className="form-input" onChange={(event) => setDueDate(event.target.value)} type="date" value={dueDate} />
        </label>
        {error && <p className="text-sm text-rose-600" role="alert">{error}</p>}
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button className="button-secondary" onClick={onClose} type="button">Cancel</button>
          <button className="button-primary" disabled={!name.trim()} type="submit">Save changes</button>
        </div>
      </form>
    </Modal>
  );
}

export default function ProjectBoardPage({ projectId, boardMode, onBack, onOpenBoard, user }) {
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [editingTask, setEditingTask] = useState(undefined);
  const [initialStatus, setInitialStatus] = useState("todo");
  const [editingProject, setEditingProject] = useState(false);
  const [editingMembers, setEditingMembers] = useState(false);

  async function loadProject() {
    setLoading(true);
    setError("");
    try {
      const [projectPayload, taskPayload] = await Promise.all([
        apiRequest(`/projects/${projectId}`),
        apiRequest(`/projects/${projectId}/tasks?limit=100`),
      ]);
      setProject(projectPayload.data);
      setTasks(taskPayload.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProject();
  }, [projectId]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const visibleTasks = useMemo(
    () => tasks.filter((task) => (
      (priorityFilter === "all" || task.priority === priorityFilter) &&
      (
        assigneeFilter === "all" ||
        (assigneeFilter === "unassigned" ? !task.assignee : task.assignee?.id === assigneeFilter)
      )
    )),
    [tasks, priorityFilter, assigneeFilter],
  );

  const canManageProject = project
    ? project.owner.id === user?.id ||
      project.members.some((member) => member.user.id === user?.id && member.role === "admin")
    : false;

  function canEditTask(task) {
    if (!task) return true;
    return canManageProject ||
      task.createdBy?.id === user?.id ||
      task.assignee?.id === user?.id;
  }

  async function refreshTasks() {
    const payload = await apiRequest(`/projects/${projectId}/tasks?limit=100`);
    setTasks(payload.data);
  }

  async function reconcilePartialTaskMutation(requestError) {
    if (requestError.code !== "ACTIVITY_RECORDING_FAILED") return false;
    try {
      await refreshTasks();
    } catch (refreshError) {
      throw new Error(`${requestError.message} The board could not be refreshed: ${refreshError.message}`);
    }
    setEditingTask(undefined);
    setToast(requestError.message);
    return true;
  }

  async function moveTask(task, status) {
    if (task.status === status) return;
    const previousTasks = tasks;
    setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status } : item));
    try {
      await apiRequest(`/tasks/${task.id}/status`, { method: "PATCH", body: { status } });
    } catch (requestError) {
      try {
        if (await reconcilePartialTaskMutation(requestError)) return;
      } catch (refreshError) {
        setToast(refreshError.message);
        return;
      }
      setTasks(previousTasks);
      setToast(requestError.message);
    }
  }

  function openTask(task = null, status = "todo") {
    setInitialStatus(status);
    setEditingTask(task);
  }

  async function saveTask(values) {
    const payload = editingTask
      ? await apiRequest(`/tasks/${editingTask.id}`, { method: "PATCH", body: values })
      : await apiRequest(`/projects/${projectId}/tasks`, { method: "POST", body: values });
    if (editingTask) {
      setTasks((current) => current.map((task) => task.id === editingTask.id ? payload.data : task));
    } else {
      setTasks((current) => [payload.data, ...current]);
    }
    setEditingTask(undefined);
    setToast(editingTask ? "Task updated" : "Task created");
    return payload;
  }

  async function saveTaskWithRecovery(values) {
    try {
      await saveTask(values);
    } catch (requestError) {
      if (await reconcilePartialTaskMutation(requestError)) return;
      throw requestError;
    }
  }

  async function deleteTask(task) {
    try {
      await apiRequest(`/tasks/${task.id}`, { method: "DELETE" });
      setTasks((current) => current.filter((item) => item.id !== task.id));
      setEditingTask(undefined);
      setToast("Task deleted");
    } catch (requestError) {
      if (await reconcilePartialTaskMutation(requestError)) return;
      throw requestError;
    }
  }

  async function saveProject(values) {
    const payload = await apiRequest(`/projects/${projectId}`, { method: "PATCH", body: values });
    setProject(payload.data);
    setEditingProject(false);
    setToast("Project updated");
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        <div className="grid grid-cols-4 gap-4">{[1, 2, 3, 4].map((item) => <div className="h-96 animate-pulse rounded-2xl bg-slate-200" key={item} />)}</div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="font-semibold text-rose-800">{error || "Project could not be found."}</p>
        <button className="button-secondary mt-4" onClick={loadProject} type="button">Try again</button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {boardMode ? (
        <>
          <header className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
            <div>
              <button className="mb-3 text-sm font-medium text-slate-500 hover:text-violet-700" onClick={onBack} type="button">
                ← All projects
              </button>
              <p className="text-sm font-medium text-slate-500">Projects / {project.name}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-semibold tracking-tight text-slate-950">{project.name}</h1>
                <StatusBadge status={project.status} />
              </div>
              <p className="mt-2 text-sm text-slate-500">{tasks.length} tasks · Due {formatDate(project.dueDate)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="sr-only" htmlFor="priority-filter">Filter by priority</label>
              <select className="form-input min-w-36" id="priority-filter" onChange={(event) => setPriorityFilter(event.target.value)} value={priorityFilter}>
                <option value="all">All priorities</option>
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>
              <label className="sr-only" htmlFor="assignee-filter">Filter by assignee</label>
              <select className="form-input min-w-40" id="assignee-filter" onChange={(event) => setAssigneeFilter(event.target.value)} value={assigneeFilter}>
                <option value="all">All assignees</option>
                <option value="unassigned">Unassigned</option>
                {[project.owner, ...project.members.map((member) => member.user)].map((person) => (
                  <option key={person.id} value={person.id}>{person.name}</option>
                ))}
              </select>
              {project.status !== "archived" && (
                <button className="button-primary" onClick={() => openTask()} type="button">
                  <span aria-hidden="true" className="text-lg leading-none">+</span> Add task
                </button>
              )}
            </div>
          </header>
          {toast && (
            <div className="fixed bottom-5 right-5 z-40 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl" role="status">
              {toast}
            </div>
          )}
          {project.status === "archived" && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              This project is archived. Tasks are read-only.
            </p>
          )}
          <div className="overflow-x-auto pb-3">
            <KanbanBoard
              canEditTask={canEditTask}
              onMove={moveTask}
              onOpen={openTask}
              readOnly={project.status === "archived"}
              tasks={visibleTasks}
            />
          </div>
        </>
      ) : (
        <ProjectOverview
          onEdit={() => setEditingProject(true)}
        canManageProject={canManageProject}
        onManageMembers={() => setEditingMembers(true)}
        onOpenBoard={onOpenBoard}
          project={project}
          tasks={tasks}
        />
      )}
      {!boardMode && toast && (
        <div className="fixed bottom-5 right-5 z-40 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl" role="status">
          {toast}
        </div>
      )}
      {editingTask !== undefined && (
        <TaskEditor
          initialStatus={initialStatus}
          onClose={() => setEditingTask(undefined)}
          onDelete={deleteTask}
          onSave={saveTaskWithRecovery}
          project={project}
          readOnly={project.status === "archived" || !canEditTask(editingTask)}
          task={editingTask}
        />
      )}
      {editingMembers && (
        <MembersEditor
          onClose={() => setEditingMembers(false)}
          onProjectChange={setProject}
          project={project}
        />
      )}
      {editingProject && (
        <ProjectEditor
          onClose={() => setEditingProject(false)}
          onSave={saveProject}
          project={project}
        />
      )}
    </div>
  );
}
