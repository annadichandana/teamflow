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
});
