import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError.js";

const statuses = new Set(["active", "completed", "archived"]);
const roles = new Set(["admin", "member"]);
const projectFields = new Set(["name", "description", "status", "startDate", "dueDate"]);
const projectCreateFields = new Set(["name", "description", "startDate", "dueDate"]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function assertObject(value, message) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ApiError(400, message, "VALIDATION_ERROR");
  }
}

function parseDate(value, field) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new ApiError(400, `${field} must be an ISO date string`, "VALIDATION_ERROR");
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, `${field} must be a valid date`, "VALIDATION_ERROR");
  }
  return date;
}

function rejectUnknownFields(body, allowedFields = projectFields) {
  const unexpected = Object.keys(body).find((field) => !allowedFields.has(field));
  if (unexpected) {
    throw new ApiError(400, `Unknown project field: ${unexpected}`, "VALIDATION_ERROR");
  }
}

export function validateProjectCreate(body) {
  assertObject(body, "Project details are required");
  rejectUnknownFields(body, projectCreateFields);

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = body.description === undefined ? "" : body.description;
  const startDate = parseDate(body.startDate, "startDate");
  const dueDate = parseDate(body.dueDate, "dueDate");

  if (!name || name.length > 120) {
    throw new ApiError(400, "Project name is required and must be at most 120 characters", "VALIDATION_ERROR");
  }
  if (typeof description !== "string" || description.length > 5000) {
    throw new ApiError(400, "Project description must be at most 5000 characters", "VALIDATION_ERROR");
  }
  if (startDate && dueDate && dueDate < startDate) {
    throw new ApiError(400, "dueDate must not be earlier than startDate", "VALIDATION_ERROR");
  }

  return { name, description: description.trim(), startDate, dueDate };
}

export function validateProjectUpdate(body, existing) {
  assertObject(body, "Project updates are required");
  rejectUnknownFields(body);
  if (Object.keys(body).length === 0) {
    throw new ApiError(400, "At least one project field is required", "VALIDATION_ERROR");
  }

  const update = {};
  if (body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 120) {
      throw new ApiError(400, "Project name must be between 1 and 120 characters", "VALIDATION_ERROR");
    }
    update.name = body.name.trim();
  }
  if (body.description !== undefined) {
    if (typeof body.description !== "string" || body.description.length > 5000) {
      throw new ApiError(400, "Project description must be at most 5000 characters", "VALIDATION_ERROR");
    }
    update.description = body.description.trim();
  }
  if (body.status !== undefined) {
    if (!statuses.has(body.status)) {
      throw new ApiError(400, "Invalid project status", "VALIDATION_ERROR");
    }
    update.status = body.status;
  }
  if (body.startDate !== undefined) update.startDate = parseDate(body.startDate, "startDate");
  if (body.dueDate !== undefined) update.dueDate = parseDate(body.dueDate, "dueDate");

  const startDate = update.startDate === undefined ? existing.startDate : update.startDate;
  const dueDate = update.dueDate === undefined ? existing.dueDate : update.dueDate;
  if (startDate && dueDate && dueDate < startDate) {
    throw new ApiError(400, "dueDate must not be earlier than startDate", "VALIDATION_ERROR");
  }

  return update;
}

export function validateProjectId(id) {
  if (typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id) || !mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid project ID", "VALIDATION_ERROR");
  }
}

export function validateMember(body) {
  assertObject(body, "Member details are required");
  const unexpected = Object.keys(body).find((field) => !["email", "role"].includes(field));
  if (unexpected) {
    throw new ApiError(400, `Unknown member field: ${unexpected}`, "VALIDATION_ERROR");
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = body.role ?? "member";
  if (!emailPattern.test(email) || email.length > 254 || !roles.has(role)) {
    throw new ApiError(400, "A valid email and project role are required", "VALIDATION_ERROR");
  }
  return { email, role };
}

export function validateMemberRole(body) {
  assertObject(body, "Member role is required");
  if (Object.keys(body).length !== 1 || !roles.has(body.role)) {
    throw new ApiError(400, "Role must be admin or member", "VALIDATION_ERROR");
  }
  return body.role;
}

export function validateListStatus(status) {
  if (status !== undefined && !statuses.has(status)) {
    throw new ApiError(400, "Invalid project status filter", "VALIDATION_ERROR");
  }
  return status;
}
