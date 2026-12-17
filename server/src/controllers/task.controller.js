import { Activity } from "../models/Activity.js";
import { Task } from "../models/Task.js";
import { recordActivity, serializeActivity } from "../services/activity.service.js";
import {
  assertProjectAssignee,
  findAccessibleTask,
  hydrateTask,
  requireTaskEditor,
  requireWritableProject,
  serializeTask,
} from "../services/task.service.js";
import { findAccessibleProject } from "../services/project.service.js";
import { validateProjectId } from "../validators/projects.js";
import {
  parseTaskPagination,
  validateTaskCreate,
  validateTaskFilters,
  validateTaskId,
  validateTaskStatus,
  validateTaskUpdate,
} from "../validators/tasks.js";

export async function listProjectTasks(request, response) {
  const projectId = request.params.projectId;
  validateProjectId(projectId);
  const project = await findAccessibleProject(projectId, request.user._id);
  const { page, limit } = parseTaskPagination(request.query);
  const filter = {
    project: project._id,
    ...validateTaskFilters(request.query),
  };
  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("assignee", "name email")
      .populate("createdBy", "name email"),
    Task.countDocuments(filter),
  ]);

  response.json({
    data: tasks.map(serializeTask),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

export async function createTask(request, response) {
  validateProjectId(request.params.projectId);
  const project = await findAccessibleProject(request.params.projectId, request.user._id);
  requireWritableProject(project);
  const input = validateTaskCreate(request.body);
  assertProjectAssignee(project, input.assignee);

  const task = await Task.create({
    ...input,
    project: project._id,
    createdBy: request.user._id,
  });
  await hydrateTask(task);
  await recordActivity({
    project: project._id,
    actor: request.user._id,
    task: task._id,
    type: "task_created",
    summary: `Created task: ${task.title}`,
  });
  response.status(201).json({ data: serializeTask(task) });
}

export async function getTask(request, response) {
  validateTaskId(request.params.taskId);
  const { task } = await findAccessibleTask(request.params.taskId, request.user._id);
  response.json({ data: serializeTask(task) });
}

export async function updateTask(request, response) {
  validateTaskId(request.params.taskId);
  const { task, project } = await findAccessibleTask(request.params.taskId, request.user._id);
  requireWritableProject(project);
  requireTaskEditor(task, project, request.user._id);

  const updates = validateTaskUpdate(request.body);
  if (updates.assignee !== undefined) {
    assertProjectAssignee(project, updates.assignee);
  }

  const changedFields = Object.keys(updates).filter(
    (field) => comparableValue(task[field]) !== comparableValue(updates[field]),
  );
  if (changedFields.length === 0) {
    response.json({ data: serializeTask(task) });
    return;
  }

  const previousStatus = task.status;
  Object.assign(task, updates);
  await task.save();
  await hydrateTask(task);

  const statusChanged = previousStatus !== task.status;
  await recordActivity({
    project: project._id,
    actor: request.user._id,
    task: task._id,
    type: statusChanged && changedFields.length === 1 ? "task_status_changed" : "task_updated",
    summary: statusChanged ? `Changed task status: ${task.title}` : `Updated task: ${task.title}`,
    metadata: {
      changedFields,
      ...(statusChanged ? { fromStatus: previousStatus, toStatus: task.status } : {}),
    },
  });
  response.json({ data: serializeTask(task) });
}

export async function updateTaskStatus(request, response) {
  validateTaskId(request.params.taskId);
  const { task, project } = await findAccessibleTask(request.params.taskId, request.user._id);
  requireWritableProject(project);
  requireTaskEditor(task, project, request.user._id);

  const status = validateTaskStatus(request.body);
  if (status === task.status) {
    response.json({ data: serializeTask(task) });
    return;
  }

  const previousStatus = task.status;
  task.status = status;
  await task.save();
  await recordActivity({
    project: project._id,
    actor: request.user._id,
    task: task._id,
    type: "task_status_changed",
    summary: `Changed task status: ${task.title}`,
    metadata: { fromStatus: previousStatus, toStatus: status, changedFields: ["status"] },
  });
  response.json({ data: serializeTask(task) });
}

export async function deleteTask(request, response) {
  validateTaskId(request.params.taskId);
  const { task, project } = await findAccessibleTask(request.params.taskId, request.user._id);
  requireWritableProject(project);
  requireTaskEditor(task, project, request.user._id);
  const taskTitle = task.title;
  await task.deleteOne();
  await recordActivity({
    project: project._id,
    actor: request.user._id,
    type: "task_deleted",
    summary: `Deleted task: ${taskTitle}`,
  });
  response.status(204).end();
}

export async function listProjectActivities(request, response) {
  validateProjectId(request.params.projectId);
  const project = await findAccessibleProject(request.params.projectId, request.user._id);
  const { page, limit } = parseTaskPagination(request.query);
  const filter = { project: project._id };
  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("actor", "name email")
      .populate("task", "title"),
    Activity.countDocuments(filter),
  ]);

  response.json({
    data: activities.map(serializeActivity),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

function comparableValue(value) {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.getTime().toString();
  if (value._id) return value._id.toString();
  if (typeof value === "object" && value.toString) return value.toString();
  return String(value);
}

