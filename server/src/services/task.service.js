import { Task } from "../models/Task.js";
import { ApiError } from "../utils/ApiError.js";
import { findAccessibleProject } from "./project.service.js";

function userSummary(user) {
  if (!user) return null;
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  };
}

export function serializeTask(task) {
  return {
    id: task._id.toString(),
    project: task.project._id ? task.project._id.toString() : task.project.toString(),
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    assignee: userSummary(task.assignee),
    createdBy: userSummary(task.createdBy),
    dueDate: task.dueDate ?? null,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

export async function findAccessibleTask(taskId, userId) {
  const task = await Task.findById(taskId)
    .populate("assignee", "name email")
    .populate("createdBy", "name email");
  if (!task) throw new ApiError(404, "Task not found", "NOT_FOUND");

  const projectId = task.project._id ?? task.project;
  const project = await findAccessibleProject(projectId, userId);
  return { task, project };
}

export function requireWritableProject(project) {
  if (project.status === "archived") {
    throw new ApiError(409, "Archived projects cannot be changed", "PROJECT_ARCHIVED");
  }
}

export function requireTaskEditor(task, project, userId) {
  if (project.owner._id.toString() === userId.toString()) return;
  const member = project.members.find(
    (entry) => entry.user._id.toString() === userId.toString(),
  );
  if (member?.role === "admin") return;
  if (
    task.createdBy._id.toString() === userId.toString() ||
    task.assignee?._id.toString() === userId.toString()
  ) {
    return;
  }
  throw new ApiError(403, "Task editor access required", "FORBIDDEN");
}

export function assertProjectAssignee(project, assigneeId) {
  if (!assigneeId) return;
  const isOwner = project.owner._id.toString() === assigneeId.toString();
  const isMember = project.members.some(
    (member) => member.user._id.toString() === assigneeId.toString(),
  );
  if (!isOwner && !isMember) {
    throw new ApiError(400, "Assignee must belong to the project", "VALIDATION_ERROR");
  }
}

export async function hydrateTask(task) {
  await task.populate("assignee", "name email");
  await task.populate("createdBy", "name email");
  return task;
}
