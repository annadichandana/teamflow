import { fireEvent, render, screen } from "@testing-library/react";
import DashboardPage from "./DashboardPage.jsx";
import { apiRequest } from "../api/http.js";

jest.mock("../api/http.js", () => ({ apiRequest: jest.fn() }));

const emptyDashboard = {
  stats: {
    totalProjects: 0,
    activeProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    tasksByStatus: { todo: 0, in_progress: 0, in_review: 0, done: 0 },
    tasksByPriority: { low: 0, medium: 0, high: 0 },
  },
  upcomingTasks: [],
  recentProjects: [],
  activities: [],
};

describe("DashboardPage", () => {
  beforeEach(() => apiRequest.mockReset());

  it("shows a loading state and friendly empty states", async () => {
    let resolveRequest;
    apiRequest.mockReturnValue(new Promise((resolve) => { resolveRequest = resolve; }));
    render(<DashboardPage onOpenProject={jest.fn()} onOpenProjects={jest.fn()} />);
    expect(screen.getByRole("status", { name: "Loading dashboard" })).toBeTruthy();
    resolveRequest({ data: emptyDashboard });
    expect(await screen.findByText(/No upcoming deadlines/)).toBeTruthy();
    expect(screen.getByText(/No activity yet/)).toBeTruthy();
    expect(screen.getByText(/No projects yet/)).toBeTruthy();
  });

  it("shows errors and lets the user retry", async () => {
    apiRequest.mockRejectedValueOnce(new Error("Service unavailable"))
      .mockResolvedValueOnce({ data: emptyDashboard });
    render(<DashboardPage onOpenProject={jest.fn()} onOpenProjects={jest.fn()} />);
    expect(await screen.findByText("Service unavailable")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(/No activity yet/)).toBeTruthy();
  });

  it("renders recent activity, deadlines, team roles, and assignees", async () => {
    const onOpenProject = jest.fn();
    apiRequest.mockResolvedValue({ data: {
      ...emptyDashboard,
      stats: { ...emptyDashboard.stats, totalProjects: 1, activeProjects: 1, totalTasks: 1, pendingTasks: 1 },
      upcomingTasks: [{ id: "task-1", project: "project-1", projectName: "Launch", title: "Review copy", dueDate: "2027-01-15T00:00:00.000Z", assignee: { id: "member-1", name: "Sam Lee" } }],
      recentProjects: [{ id: "project-1", name: "Launch", description: "", status: "active", updatedAt: "2026-12-01T00:00:00.000Z", owner: { id: "owner-1", name: "Alex Morgan" }, members: [{ user: { id: "member-1", name: "Sam Lee" }, role: "admin" }] }],
      activities: [{ id: "activity-1", type: "task_created", summary: "created task: Review copy", actor: { name: "Sam Lee" }, projectName: "Launch", task: { title: "Review copy" }, createdAt: "2026-12-17T00:00:00.000Z" }],
    } });

    render(<DashboardPage onOpenProject={onOpenProject} onOpenProjects={jest.fn()} />);
    expect(await screen.findByText("created task: Review copy")).toBeTruthy();
    expect(screen.getByText("Sam Lee · admin")).toBeTruthy();
    expect(screen.getByText(/Launch · Sam Lee/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Review copy/ }));
    expect(onOpenProject).toHaveBeenCalledWith("project-1");
  });
});
