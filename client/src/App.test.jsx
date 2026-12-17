import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "./App.jsx";
import { apiRequest } from "./api/http.js";

jest.mock("./api/http.js", () => ({
  apiRequest: jest.fn(),
}));

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  apiRequest.mockReset();
});

describe("TeamFlow app", () => {
  it("shows login for an unauthenticated visitor and opens projects after login", async () => {
    apiRequest.mockImplementation((path) => {
      if (path === "/auth/me") {
        return Promise.reject(Object.assign(new Error("Authentication required"), { status: 401 }));
      }
      if (path === "/auth/login") {
        return Promise.resolve({
          data: { id: "1", name: "Alex Morgan", email: "alex@example.com" },
        });
      }
      if (path === "/projects?limit=100") {
        return Promise.resolve({ data: [], pagination: { total: 0 } });
      }
      if (path === "/dashboard") return Promise.resolve({ data: { stats: { totalProjects: 0, activeProjects: 0, totalTasks: 0, completedTasks: 0, pendingTasks: 0, tasksByStatus: { todo: 0, in_progress: 0, in_review: 0, done: 0 }, tasksByPriority: { low: 0, medium: 0, high: 0 } }, upcomingTasks: [], recentProjects: [], activities: [] } });
      return Promise.reject(new Error(`Unexpected API request: ${path}`));
    });

    render(<App />);
    expect(await screen.findByRole("heading", { name: "Sign in to TeamFlow" })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "alex@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret123" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(
      "/auth/login",
      expect.objectContaining({ method: "POST" }),
    ));
  });

  it("returns to login when the session expires during an authenticated visit", async () => {
    apiRequest.mockImplementation((path) => {
      if (path === "/auth/me") {
        return Promise.resolve({
          data: { id: "1", name: "Alex Morgan", email: "alex@example.com" },
        });
      }
      if (path === "/projects?limit=100") {
        return Promise.resolve({ data: [], pagination: { total: 0 } });
      }
      if (path === "/dashboard") return Promise.resolve({ data: { stats: { totalProjects: 0, activeProjects: 0, totalTasks: 0, completedTasks: 0, pendingTasks: 0, tasksByStatus: { todo: 0, in_progress: 0, in_review: 0, done: 0 }, tasksByPriority: { low: 0, medium: 0, high: 0 } }, upcomingTasks: [], recentProjects: [], activities: [] } });
      return Promise.reject(new Error(`Unexpected API request: ${path}`));
    });

    render(<App />);
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeTruthy();

    act(() => window.dispatchEvent(new Event("teamflow:unauthorized")));

    expect(await screen.findByRole("heading", { name: "Sign in to TeamFlow" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("session has expired");
  });
});
