import { useEffect, useState } from "react";
import { apiRequest } from "../api/http.js";

const statusLabels = { todo: "To do", in_progress: "In progress", in_review: "In review", done: "Done" };
const priorityLabels = { high: "High", medium: "Medium", low: "Low" };

function dateLabel(value) {
  if (!value) return "No due date";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

function initials(name = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function Panel({ title, action, children }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-base font-semibold text-slate-900">{title}</h2>{action}</div>
    {children}
  </section>;
}

function Empty({ children }) {
  return <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">{children}</p>;
}

function DashboardContent({ data, onOpenProject, onOpenProjects }) {
  const { stats, upcomingTasks, recentProjects, activities } = data;
  const cards = [
    ["Total projects", stats.totalProjects, "Across your workspace", "bg-violet-50 text-violet-700"],
    ["Active projects", stats.activeProjects, "Currently in progress", "bg-blue-50 text-blue-700"],
    ["Total tasks", stats.totalTasks, `${stats.pendingTasks} still open`, "bg-amber-50 text-amber-700"],
    ["Completed tasks", stats.completedTasks, "Marked as done", "bg-emerald-50 text-emerald-700"],
  ];
  return <div className="space-y-7">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-sm font-medium text-violet-700">Your workspace</p><h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Dashboard</h1><p className="mt-2 text-sm text-slate-500">A snapshot of your projects and team activity.</p></div>
      <button className="button-primary" onClick={onOpenProjects} type="button">View projects <span aria-hidden="true">→</span></button>
    </header>

    <section aria-label="Workspace statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(([label, value, note, color]) => <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={label}>
        <div className="flex items-start justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><span className={`rounded-xl px-2.5 py-1 text-xs font-semibold ${color}`}>{label === "Total tasks" ? stats.pendingTasks : value}</span></div>
        <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{value}</p><p className="mt-1 text-xs text-slate-400">{note}</p>
      </article>)}
    </section>

    <div className="grid gap-6 xl:grid-cols-2">
      <Panel title="Tasks by status">
        <div className="space-y-4">{Object.entries(stats.tasksByStatus).map(([status, count]) => <div key={status}>
          <div className="mb-1.5 flex justify-between text-sm"><span className="text-slate-600">{statusLabels[status] ?? status}</span><span className="font-medium text-slate-800">{count}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-violet-500" style={{ width: `${stats.totalTasks ? count / stats.totalTasks * 100 : 0}%` }} /></div>
        </div>)}</div>
      </Panel>
      <Panel title="Tasks by priority">
        <div className="grid grid-cols-3 gap-3">{Object.entries(stats.tasksByPriority).map(([priority, count]) => <div className="rounded-xl bg-slate-50 px-3 py-4 text-center" key={priority}><p className="text-2xl font-semibold text-slate-900">{count}</p><p className="mt-1 text-xs font-medium text-slate-500">{priorityLabels[priority] ?? priority}</p></div>)}</div>
        <p className="mt-4 text-xs text-slate-400">{stats.pendingTasks} pending tasks across all accessible projects.</p>
      </Panel>
    </div>

    <div className="grid gap-6 xl:grid-cols-2">
      <Panel title="Upcoming deadlines">
        {upcomingTasks.length ? <div className="divide-y divide-slate-100">{upcomingTasks.map((task) => <button className="flex w-full items-center gap-3 py-3 text-left first:pt-0 last:pb-0" key={task.id} onClick={() => onOpenProject(task.project)} type="button">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">◷</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-slate-800">{task.title}</span><span className="block truncate text-xs text-slate-500">{task.projectName}{task.assignee ? ` · ${task.assignee.name}` : " · Unassigned"}</span></span><span className="shrink-0 text-xs font-medium text-slate-500">{dateLabel(task.dueDate)}</span>
        </button>)}</div> : <Empty>No upcoming deadlines. Tasks with future due dates will appear here.</Empty>}
      </Panel>
      <Panel title="Recently updated projects">
        {recentProjects.length ? <div className="divide-y divide-slate-100">{recentProjects.map((project) => <button className="flex w-full items-center gap-3 py-3 text-left first:pt-0 last:pb-0" key={project.id} onClick={() => onOpenProject(project.id)} type="button">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-sm font-bold text-violet-700">{initials(project.name)}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-slate-800">{project.name}</span><span className="mt-1 block text-xs text-slate-400">Updated {dateLabel(project.updatedAt)}</span><span className="mt-2 flex flex-wrap gap-1.5">{[{ user: project.owner, role: "Owner" }, ...project.members.map((member) => ({ user: member.user, role: member.role }))].slice(0, 5).map((person) => <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 py-0.5 pl-0.5 pr-2 text-[11px] text-slate-600" key={person.user.id} title={`${person.user.name} · ${person.role}`}><span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-100 text-[9px] font-bold text-violet-700">{initials(person.user.name)}</span>{person.user.name} · {person.role}</span>)}</span></span><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium capitalize text-emerald-700">{project.status}</span>
        </button>)}</div> : <Empty>No projects yet. Create a project to see it here.</Empty>}
      </Panel>
    </div>

    <Panel title="Recent activity">
      {activities.length ? <div className="divide-y divide-slate-100">{activities.map((activity) => <div className="flex gap-3 py-4 first:pt-0 last:pb-0" key={activity.id}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">{initials(activity.actor?.name)}</span><div className="min-w-0 flex-1"><p className="text-sm text-slate-700"><span className="font-semibold text-slate-900">{activity.actor?.name ?? "A team member"}</span> {activity.summary}</p><p className="mt-1 truncate text-xs text-slate-400">{activity.projectName}{activity.task ? ` · ${activity.task.title}` : ""} · {new Date(activity.createdAt).toLocaleString()}</p></div><span className="hidden shrink-0 rounded-lg bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-500 sm:block">{activity.type.replaceAll("_", " ")}</span>
      </div>)}</div> : <Empty>No activity yet. Project and task updates will show up here.</Empty>}
    </Panel>
  </div>;
}

export default function DashboardPage({ onOpenProject, onOpenProjects }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const payload = await apiRequest("/dashboard");
      setData(payload.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadDashboard(); }, []);
  if (loading) return <div aria-label="Loading dashboard" className="space-y-6" role="status"><div className="h-10 w-56 animate-pulse rounded-lg bg-slate-200" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((item) => <div className="h-32 animate-pulse rounded-2xl bg-slate-200" key={item} />)}</div><div className="h-80 animate-pulse rounded-2xl bg-slate-200" /></div>;
  if (error) return <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center"><h1 className="text-xl font-semibold text-rose-900">Dashboard couldn’t load</h1><p className="mt-2 text-sm text-rose-700">{error}</p><button className="button-secondary mt-5" onClick={loadDashboard} type="button">Try again</button></div>;
  return <DashboardContent data={data} onOpenProject={onOpenProject} onOpenProjects={onOpenProjects} />;
}
