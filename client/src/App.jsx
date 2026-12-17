import { useEffect, useState } from "react";
import { apiRequest } from "./api/http.js";
import AuthPage from "./pages/AuthPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import ProjectBoardPage from "./pages/ProjectBoardPage.jsx";
import ProjectsPage from "./pages/ProjectsPage.jsx";
import { useNavigation } from "./hooks/useNavigation.js";

function Logo({ small = false }) {
  return (
    <span className="flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-base font-bold text-white">
        T
      </span>
      {!small && <span className="text-lg font-bold tracking-tight text-white">teamflow</span>}
    </span>
  );
}

function NavigationItem({ active, children, icon, onClick }) {
  return (
    <button
      aria-current={active ? "page" : undefined}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        active
          ? "bg-white/10 text-white"
          : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
      }`}
      onClick={onClick}
      type="button"
    >
      <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center">{icon}</span>
      {children}
    </button>
  );
}

function Sidebar({ pathname, navigate, user, onLogout }) {
  const projectActive = pathname.startsWith("/projects");
  const dashboardActive = pathname === "/" || pathname === "/dashboard";
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-slate-950 px-4 py-6 text-white lg:flex">
        <div className="px-3"><Logo /></div>
        <div className="mt-9 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
          Workspace
        </div>
        <nav aria-label="Main navigation" className="mt-3 space-y-1">
          <NavigationItem active={dashboardActive} icon={<span aria-hidden="true">▦</span>} onClick={() => navigate("/dashboard")}>Dashboard</NavigationItem>
          <NavigationItem
            active={projectActive}
            icon={<svg fill="none" height="19" viewBox="0 0 20 20" width="19"><rect height="13" rx="2" stroke="currentColor" strokeWidth="1.5" width="14" x="3" y="4" /><path d="M7 2.5v4M13 2.5v4M3 8h14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" /></svg>}
            onClick={() => navigate("/projects")}
          >
            Projects
          </NavigationItem>
        </nav>
        <div className="mt-auto">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-semibold text-slate-200">TeamFlow tip</p>
            <p className="mt-1.5 text-xs leading-5 text-slate-400">
              Move a task across the board to keep your team in sync.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-xl px-2 py-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500 text-sm font-bold text-white">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-slate-200">{user.name}</span>
              <span className="block truncate text-xs text-slate-500">{user.email}</span>
            </span>
            <button
              aria-label="Sign out"
              className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              onClick={onLogout}
              type="button"
            >
              <svg aria-hidden="true" fill="none" height="18" viewBox="0 0 20 20" width="18">
                <path d="M8 3H4.5A1.5 1.5 0 0 0 3 4.5v11A1.5 1.5 0 0 0 4.5 17H8m3-3 4-4-4-4m4 4H7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
              </svg>
            </button>
          </div>
        </div>
      </aside>
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3 lg:hidden">
        <Logo small={false} />
        <button
          aria-label="Sign out"
          className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          onClick={onLogout}
          type="button"
        >
          Sign out
        </button>
      </div>
    </>
  );
}

function Workspace({ pathname, navigate, user, onLogout, children }) {
  const title = pathname.includes("/board") ? "Project board" : "Team workspace";
  return (
    <div className="min-h-screen bg-slate-50 lg:pl-64">
      <Sidebar navigate={navigate} onLogout={onLogout} pathname={pathname} user={user} />
      <div className="sticky top-0 z-20 hidden h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-8 backdrop-blur lg:flex">
        <div>
          <p className="text-xs font-medium text-slate-400">TeamFlow</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-800">{title}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Workspace active
          </span>
        </div>
      </div>
      <main className="mx-auto max-w-[1500px] px-5 pb-24 pt-7 sm:px-8 sm:pt-9 lg:pb-9">
        {children}
      </main>
      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-slate-200 bg-white px-5 py-2 lg:hidden">
        <button
          aria-current={pathname.startsWith("/projects") ? "page" : undefined}
          className="flex flex-1 flex-col items-center gap-1 py-1 text-xs font-medium text-violet-700"
          onClick={() => navigate(pathname.startsWith("/projects") ? "/dashboard" : "/projects")}
          type="button"
        >
          <span aria-hidden="true" className="text-lg">▤</span>
          {pathname.startsWith("/projects") ? "Dashboard" : "Projects"}
        </button>
      </nav>
    </div>
  );
}

export default function App() {
  const { pathname, navigate } = useNavigation();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState("");

  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
      setSessionNotice("Your session has expired. Please sign in again.");
      navigate("/login", { replace: true });
    }

    window.addEventListener("teamflow:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("teamflow:unauthorized", handleUnauthorized);
  }, [navigate]);

  useEffect(() => {
    let active = true;
    apiRequest("/auth/me")
      .then((payload) => {
        if (active) setUser(payload.data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.status !== 401) setSessionNotice(error.message);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user && (pathname === "/login" || pathname === "/register" || pathname === "/")) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, pathname, navigate]);

  async function handleLogout() {
    setSessionNotice("");
    try {
      await apiRequest("/auth/logout", { method: "POST" });
      setUser(null);
      navigate("/login", { replace: true });
    } catch (error) {
      setSessionNotice(error.message);
    }
  }

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div aria-label="Loading TeamFlow" className="flex items-center gap-3 text-sm font-medium text-slate-500" role="status">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-violet-200 border-t-violet-600" />
          Loading your workspace...
        </div>
      </main>
    );
  }

  if (!user) {
    const mode = pathname === "/register" ? "register" : "login";
    return (
      <AuthPage
        mode={mode}
        notice={sessionNotice}
        onAuthenticated={(authenticatedUser) => {
          setUser(authenticatedUser);
          setSessionNotice("");
          navigate("/dashboard", { replace: true });
        }}
        onModeChange={(nextMode) => navigate(`/${nextMode}`)}
      />
    );
  }

  const boardMatch = pathname.match(/^\/projects\/([a-f\d]{24})\/board$/i);
  const projectMatch = pathname.match(/^\/projects\/([a-f\d]{24})$/i);
  let page;
  if (pathname === "/" || pathname === "/dashboard") {
    page = <DashboardPage onOpenProject={(projectId) => navigate(`/projects/${projectId}`)} onOpenProjects={() => navigate("/projects")} />;
  } else if (pathname === "/projects") {
    page = <ProjectsPage onOpenProject={(project) => navigate(`/projects/${project.id}`)} />;
  } else if (projectMatch || boardMatch) {
    const projectId = (projectMatch ?? boardMatch)[1];
    page = (
      <ProjectBoardPage
        boardMode={Boolean(boardMatch)}
        onBack={() => navigate("/projects")}
        onOpenBoard={() => navigate(`/projects/${projectId}/board`)}
        projectId={projectId}
        user={user}
      />
    );
  } else {
    page = (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Page not found</h1>
        <button className="button-primary mt-5" onClick={() => navigate("/projects")} type="button">
          Back to projects
        </button>
      </div>
    );
  }

  return (
    <>
      {sessionNotice && (
        <div className="fixed right-5 top-5 z-50 max-w-sm rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm text-rose-700 shadow-xl" role="alert">
          {sessionNotice}
        </div>
      )}
      <Workspace navigate={navigate} onLogout={handleLogout} pathname={pathname} user={user}>
        {page}
      </Workspace>
    </>
  );
}
