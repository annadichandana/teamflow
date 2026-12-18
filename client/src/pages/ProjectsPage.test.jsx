import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ProjectsPage from "./ProjectsPage.jsx";
import { apiRequest } from "../api/http.js";

jest.mock("../api/http.js", () => ({ apiRequest: jest.fn() }));

describe("ProjectsPage", () => {
  beforeEach(() => apiRequest.mockReset());

  it("loads an empty state and creates a project through the API", async () => {
    const project = {
      id: "project-1",
      name: "New workspace project",
      description: "Planning",
      owner: { id: "user-1", name: "Alex" },
      members: [],
      status: "active",
      dueDate: null,
    };
    apiRequest.mockImplementation((path, options) => {
      if (path === "/projects?limit=100") return Promise.resolve({ data: [] });
      if (path === "/projects" && options.method === "POST") return Promise.resolve({ data: project });
      return Promise.reject(new Error(`Unexpected API request: ${path}`));
    });

    render(<ProjectsPage onOpenProject={jest.fn()} />);
    expect(await screen.findByText("Your next project starts here")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "New project" }));
    fireEvent.change(screen.getByLabelText("Project name"), { target: { value: "New workspace project" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Planning" } });
    fireEvent.click(screen.getByRole("button", { name: "Create project" }));

    expect(await screen.findByRole("heading", { name: "New workspace project" })).toBeTruthy();
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/projects", {
      method: "POST",
      body: expect.objectContaining({ name: "New workspace project", description: "Planning" }),
    }));
  });
});
