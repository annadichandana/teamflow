import { fireEvent, render, screen } from "@testing-library/react";
import KanbanBoard from "./KanbanBoard.jsx";

describe("KanbanBoard", () => {
  it("renders all four statuses and provides an accessible status control", () => {
    const task = {
      id: "task-1",
      title: "Plan kickoff",
      description: "Prepare the agenda",
      status: "todo",
      priority: "high",
      assignee: { id: "user-1", name: "Jordan Lee" },
    };

    render(<KanbanBoard tasks={[task]} onMove={jest.fn()} onOpen={jest.fn()} />);

    expect(screen.getByRole("heading", { name: /to do/i })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /in progress/i })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /in review/i })).toBeTruthy();
    expect(screen.getByRole("heading", { name: /done/i })).toBeTruthy();
    expect(screen.getByText("Plan kickoff")).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Move Plan kickoff" })).toHaveProperty("value", "todo");
  });

  it("moves a task through its keyboard-accessible status selector", () => {
    const onMove = jest.fn();
    const task = {
      id: "task-1",
      title: "Plan kickoff",
      status: "todo",
      priority: "medium",
      assignee: null,
    };

    render(<KanbanBoard tasks={[task]} onMove={onMove} onOpen={jest.fn()} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Move Plan kickoff" }), {
      target: { value: "in_progress" },
    });

    expect(onMove).toHaveBeenCalledWith(task, "in_progress");
  });
});
