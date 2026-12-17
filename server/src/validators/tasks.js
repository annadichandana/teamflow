import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError.js";

const statuses = new Set(["todo", "in_progress", "in_review", "done"]);
const priorities = new Set(["low", "medium", "high"]);
const taskFields = new Set(["title", "description", "status", "priority", "assignee", "dueDate"]);
const updateFields = new Set(taskFields);

function assertObject(value, message) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ApiError(400, message, "VALIDATION_ERROR");
  }
}

function parseDueDate(value) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new ApiError(400, "dueDate must be an ISO date string", "VALIDATION_ERROR");
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, "dueDate must be a valid date", "VALIDATION_ERROR");
  }
  return date;
}

function validateAssignee(value) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (
    typeof value !== "string" ||
    !/^[a-f\d]{24}$/i.test(value) ||
    !mongoose.isValidObjectId(value)
  ) {
    throw new ApiError(400, "assignee must be a valid user ID", "VALIDATION_ERROR");
  }
  return value;
}

function rejectUnknownFields(body, allowedFields) {
  const unexpected = Object.keys(body).find((field) => !allowedFields.has(field));
  if (unexpected) {
    throw new ApiError(400, `Unknown task field: ${unexpected}`, "VALIDATION_ERROR");
  }
}

export function validateTaskId(id) {
  if (typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id) || !mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid task ID", "VALIDATION_ERROR");
  }
}

export function validateTaskCreate(body) {
  assertObject(body, "Task details are required");
  rejectUnknownFields(body, taskFields);

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = body.description === undefined ? "" : body.description;
  const status = body.status ?? "todo";
  const priority = body.priority ?? "medium";

  if (!title || title.length > 160) {
    throw new ApiError(400, "Task title is required and must be at most 160 characters", "VALIDATION_ERROR");
  }
  if (typeof description !== "string" || description.length > 10000) {
    throw new ApiError(400, "Task description must be at most 10000 characters", "VALIDATION_ERROR");
  }
  if (!statuses.has(status)) {
    throw new ApiError(400, "Invalid task status", "VALIDATION_ERROR");
  }
  if (!priorities.has(priority)) {
    throw new ApiError(400, "Invalid task priority", "VALIDATION_ERROR");
  }

  return {
    title,
    description: description.trim(),
    status,
    priority,
    assignee: validateAssignee(body.assignee),
    dueDate: parseDueDate(body.dueDate),
  };
}

export function validateTaskUpdate(body) {
  assertObject(body, "Task updates are required");
  rejectUnknownFields(body, updateFields);
  if (Object.keys(body).length === 0) {
    throw new ApiError(400, "At least one task field is required", "VALIDATION_ERROR");
  }

  const update = {};
  if (body.title !== undefined) {
    if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 160) {
      throw new ApiError(400, "Task title must be between 1 and 160 characters", "VALIDATION_ERROR");
    }
    update.title = body.title.trim();
  }
  if (body.description !== undefined) {
    if (typeof body.description !== "string" || body.description.length > 10000) {
      throw new ApiError(400, "Task description must be at most 10000 characters", "VALIDATION_ERROR");
    }
    update.description = body.description.trim();
  }
  if (body.status !== undefined) {
    if (!statuses.has(body.status)) {
      throw new ApiError(400, "Invalid task status", "VALIDATION_ERROR");
    }
    update.status = body.status;
  }
  if (body.priority !== undefined) {
    if (!priorities.has(body.priority)) {
      throw new ApiError(400, "Invalid task priority", "VALIDATION_ERROR");
    }
    update.priority = body.priority;
  }
  if (body.assignee !== undefined) update.assignee = validateAssignee(body.assignee);
  if (body.dueDate !== undefined) update.dueDate = parseDueDate(body.dueDate);

  return update;
}

export function validateTaskStatus(body) {
  assertObject(body, "Task status is required");
  if (Object.keys(body).length !== 1 || !statuses.has(body.status)) {
    throw new ApiError(400, "Invalid task status", "VALIDATION_ERROR");
  }
  return body.status;
}

export function validateTaskFilters(query) {
  const filter = {};
  if (query.status !== undefined) {
    if (!statuses.has(query.status)) throw new ApiError(400, "Invalid task status filter", "VALIDATION_ERROR");
    filter.status = query.status;
  }
  if (query.priority !== undefined) {
    if (!priorities.has(query.priority)) throw new ApiError(400, "Invalid task priority filter", "VALIDATION_ERROR");
    filter.priority = query.priority;
  }
  if (query.assignee !== undefined) filter.assignee = validateAssignee(query.assignee);
  const dueBefore = query.dueBefore === undefined ? undefined : parseFilterDate(query.dueBefore, "dueBefore");
  const dueAfter = query.dueAfter === undefined ? undefined : parseFilterDate(query.dueAfter, "dueAfter");
  if (dueBefore && dueAfter && dueAfter > dueBefore) {
    throw new ApiError(400, "dueAfter must not be later than dueBefore", "VALIDATION_ERROR");
  }
  if (dueBefore || dueAfter) {
    filter.dueDate = {};
    if (dueBefore) filter.dueDate.$lte = dueBefore;
    if (dueAfter) filter.dueDate.$gte = dueAfter;
  }
  return filter;
}

export function parseTaskPagination(query) {
  const page = parsePositiveInteger(query.page, 1, 100000);
  const limit = parsePositiveInteger(query.limit, 20, 100);
  return { page, limit };
}

function parsePositiveInteger(value, defaultValue, maximum) {
  if (value === undefined) return defaultValue;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new ApiError(400, "Pagination values must be positive integers", "VALIDATION_ERROR");
  }
  return Math.min(parsed, maximum);
}

function parseFilterDate(value, field) {
  if (typeof value !== "string" || !value) {
    throw new ApiError(400, `${field} must be a date string`, "VALIDATION_ERROR");
  }
  return parseDueDate(value);
}
