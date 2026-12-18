import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ProjectBoardPage from "./ProjectBoardPage.jsx";
import { apiRequest } from "../api/http.js";

jest.mock("../api/http.js", () => ({
  apiRequest: jest.fn(),
}));

describe("ProjectBoardPage", () => {
  it("rolls a status change back when the API rejects it", async () => {
    const project = {
      id: "0123456789abcdef01234567",
      name: "Launch",
      description: "",
      status: "active",
      dueDate: null,
      owner: { id: "user-1", name: "Alex", email: "alex@example.com" },
      members: [],
    };
    const task = {
      id: "task-1",
      project: project.id,
      title: "Write launch plan",
      description: "",
      status: "todo",
      priority: "high",
      assignee: { id: "user-1", name: "Alex", email: "alex@example.com" },
      createdBy: { id: "user-1", name: "Alex", email: "alex@example.com" },
      dueDate: null,
      updatedAt: new Date().toISOString(),
    };
    apiRequest.mockImplementation((path, options) => {
      if (path === `/projects/${project.id}`) return Promise.resolve({ data: project });
      if (path === `/projects/${project.id}/tasks?limit=100`) return Promise.resolve({ data: [task] });
      if (path === `/tasks/${task.id}/status` && options?.method === "PATCH") {
        return Promise.reject(new Error("Update denied"));
      }
      return Promise.reject(new Error(`Unexpected API request: ${path}`));
    });

    render(
      <ProjectBoardPage
        boardMode
        onBack={jest.fn()}
        onOpenBoard={jest.fn()}
        projectId={project.id}
        user={{ id: "user-1", name: "Alex", email: "alex@example.com" }}
      />,
    );

    const statusSelect = await screen.findByRole("combobox", { name: "Move Write launch plan" });
    fireEvent.change(statusSelect, { target: { value: "done" } });

    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Move Write launch plan" })).toHaveProperty("value", "todo"),
    );
    expect(screen.getByRole("status").textContent).toContain("Update denied");
  });

  it("refreshes the board when the server saved a task but failed to record activity", async () => {
    const project = {
      id: "0123456789abcdef01234567",
      name: "Launch",
      description: "",
      status: "active",
      dueDate: null,
      owner: { id: "user-1", name: "Alex", email: "alex@example.com" },
      members: [],
    };
    const task = {
      id: "task-1",
      project: project.id,
      title: "Write launch plan",
      description: "",
      status: "todo",
      priority: "high",
      assignee: { id: "user-1", name: "Alex", email: "alex@example.com" },
      createdBy: { id: "user-1", name: "Alex", email: "alex@example.com" },
      dueDate: null,
      updatedAt: new Date().toISOString(),
    };
    let taskListRequests = 0;
    apiRequest.mockImplementation((path) => {
      if (path === `/projects/${project.id}`) return Promise.resolve({ data: project });
      if (path === `/projects/${project.id}/tasks?limit=100`) {
        taskListRequests += 1;
        const refreshedTask = { ...task, status: "done" };
        return Promise.resolve({ data: [taskListRequests === 1 ? task : refreshedTask] });
      }
      if (path === `/tasks/${task.id}/status`) {
        return Promise.reject(Object.assign(
          new Error("The change was saved, but its activity event could not be recorded."),
          { code: "ACTIVITY_RECORDING_FAILED" },
        ));
      }
      return Promise.reject(new Error(`Unexpected API request: ${path}`));
    });

    render(
      <ProjectBoardPage
        boardMode
        onBack={jest.fn()}
        onOpenBoard={jest.fn()}
        projectId={project.id}
        user={{ id: "user-1", name: "Alex", email: "alex@example.com" }}
      />,
    );

    fireEvent.change(await screen.findByRole("combobox", { name: "Move Write launch plan" }), {
      target: { value: "done" },
    });

    await waitFor(() => expect(taskListRequests).toBe(2));
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Move Write launch plan" })).toHaveProperty("value", "done"),
    );
    expect(screen.getByRole("status").textContent).toContain("activity event could not be recorded");
  });

  it("allows a project member to open the create-task form", async () => {
    const project = {
      id: "0123456789abcdef01234567",
      name: "Launch",
      description: "",
      status: "active",
      dueDate: null,
      owner: { id: "owner-1", name: "Owner", email: "owner@example.com" },
      members: [{
        user: { id: "member-1", name: "Member", email: "member@example.com" },
        role: "member",
      }],
    };
    apiRequest.mockImplementation((path) => {
      if (path === `/projects/${project.id}`) return Promise.resolve({ data: project });
      if (path === `/projects/${project.id}/tasks?limit=100`) return Promise.resolve({ data: [] });
      return Promise.reject(new Error(`Unexpected API request: ${path}`));
    });

    render(
      <ProjectBoardPage
        boardMode
        onBack={jest.fn()}
        onOpenBoard={jest.fn()}
        projectId={project.id}
        user={{ id: "member-1", name: "Member", email: "member@example.com" }}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Add task" }));
    expect(await screen.findByRole("heading", { name: "Create task" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Task title" }).disabled).toBe(false);
  });

  it("edits project details through the API", async () => {
    const project = {
      id: "0123456789abcdef01234567",
      name: "Launch",
      description: "Initial plan",
      status: "active",
      dueDate: null,
      owner: { id: "user-1", name: "Alex", email: "alex@example.com" },
      members: [],
    };
    apiRequest.mockImplementation((path, options) => {
      if (path === `/projects/${project.id}` && options?.method === "PATCH") {
        return Promise.resolve({ data: { ...project, ...options.body } });
      }
      if (path === `/projects/${project.id}`) return Promise.resolve({ data: project });
      if (path === `/projects/${project.id}/tasks?limit=100`) return Promise.resolve({ data: [] });
      return Promise.reject(new Error(`Unexpected API request: ${path}`));
    });

    render(
      <ProjectBoardPage
        boardMode={false}
        onBack={jest.fn()}
        onOpenBoard={jest.fn()}
        projectId={project.id}
        user={{ id: "user-1", name: "Alex", email: "alex@example.com" }}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Edit details" }));
    fireEvent.change(screen.getByLabelText("Project name"), { target: { value: "Launch plan" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("heading", { name: "Launch plan" })).toBeTruthy();
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(`/projects/${project.id}`, {
      method: "PATCH",
      body: expect.objectContaining({ name: "Launch plan" }),
    }));
  });
});
