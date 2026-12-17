import { useEffect, useState } from "react";
import { apiRequest } from "../api/http.js";
import Modal from "../components/Modal.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";

function ProjectForm({ onCancel, onCreate, submitting }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try {
      await onCreate({
        name: name.trim(),
        description: description.trim(),
        ...(dueDate ? { dueDate: new Date(`${dueDate}T23:59:59.000Z`).toISOString() } : {}),
      });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <Modal onClose={onCancel} title="Create a project">
      <form className="space-y-5" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Project name</span>
          <input
            autoFocus
            className="form-input"
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Website redesign"
            required
            value={name}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Description</span>
          <textarea
            className="form-input min-h-24 resize-y"
            maxLength={5000}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="What are you working toward?"
            rows={3}
            value={description}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Target date</span>
          <input
            className="form-input"
            onChange={(event) => setDueDate(event.target.value)}
            type="date"
            value={dueDate}
          />
        </label>
        {error && <p className="text-sm text-rose-600" role="alert">{error}</p>}
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button className="button-secondary" onClick={onCancel} type="button">Cancel</button>
          <button className="button-primary" disabled={submitting || !name.trim()} type="submit">
            {submitting ? "Creating…" : "Create project"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ProjectCard({ project, onOpen }) {
  const members = project.members ?? [];
  return (
    <button
      className="group flex min-h-56 flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-lg hover:shadow-slate-200/50"
      onClick={() => onOpen(project)}
      type="button"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
          <svg aria-hidden="true" fill="none" height="22" viewBox="0 0 24 24" width="22">
            <path d="M4.5 6.5h15v12h-15zM8 3.5v6m8-6v6M4.5 10h15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
          </svg>
        </span>
        <StatusBadge status={project.status} />
      </div>
      <h3 className="mt-5 line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-violet-700">
        {project.name}
      </h3>
      <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
        {project.description || "No description yet."}
      </p>
      <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="flex -space-x-2" aria-label={`${members.length + 1} project members`}>
          {[project.owner, ...members.map((entry) => entry.user)].slice(0, 4).map((person) => (
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-[10px] font-bold text-slate-700"
              key={person.id}
              title={person.name}
            >
              {person.name?.slice(0, 1).toUpperCase()}
            </span>
          ))}
          {members.length > 3 && (
            <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-violet-100 text-[10px] font-bold text-violet-700">
              +{members.length - 3}
            </span>
          )}
        </div>
        <span className="text-xs text-slate-500">
          {project.dueDate
            ? `Due ${new Date(project.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
            : `${members.length + 1} people`}
        </span>
      </div>
    </button>
  );
}

export default function ProjectsPage({ onOpenProject }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/projects?limit=100", { signal: controller.signal })
      .then((payload) => setProjects(payload.data))
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  async function createProject(values) {
    setSubmitting(true);
    try {
      const payload = await apiRequest("/projects", { method: "POST", body: values });
      setProjects((current) => [payload.data, ...current]);
      setShowCreate(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-slate-500">Workspace / Projects</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Projects</h1>
          <p className="mt-2 text-sm text-slate-500">A home for the work your team is moving forward.</p>
        </div>
        <button className="button-primary self-start sm:self-auto" onClick={() => setShowCreate(true)} type="button">
          <span aria-hidden="true" className="text-lg leading-none">+</span>
          New project
        </button>
      </header>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          <span>{error}</span>
          <button className="font-semibold underline" onClick={() => window.location.reload()} type="button">Retry</button>
        </div>
      )}

      <section aria-label="Your projects">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((item) => <div className="h-56 animate-pulse rounded-2xl bg-slate-200" key={item} />)}
          </div>
        ) : projects.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard key={project.id} onOpen={onOpenProject} project={project} />
            ))}
          </div>
        ) : !error ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-2xl text-violet-700">✦</div>
            <h2 className="mt-5 text-lg font-semibold text-slate-900">Your next project starts here</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              Create a project to bring tasks, teammates, and deadlines into one shared space.
            </p>
            <button className="button-primary mt-6" onClick={() => setShowCreate(true)} type="button">
              Create your first project
            </button>
          </div>
        ) : null}
      </section>

      {showCreate && (
        <ProjectForm
          onCancel={() => setShowCreate(false)}
          onCreate={createProject}
          submitting={submitting}
        />
      )}
    </div>
  );
}
