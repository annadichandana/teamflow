import mongoose from "mongoose";
import { Project } from "../models/Project.js";
import { ApiError } from "../utils/ApiError.js";
import { recordActivity } from "../services/activity.service.js";
import {
  addProjectMember,
  findAccessibleProject,
  requireProjectManager,
  requireProjectOwner,
  serializeProject,
} from "../services/project.service.js";
import {
  validateListStatus,
  validateMember,
  validateMemberRole,
  validateProjectCreate,
  validateProjectId,
  validateProjectUpdate,
} from "../validators/projects.js";

function validateUserId(id) {
  if (typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id) || !mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid user ID", "VALIDATION_ERROR");
  }
}

export async function listProjects(request, response) {
  const status = validateListStatus(request.query.status);
  const page = parsePositiveInteger(request.query.page, 1, 100000);
  const limit = parsePositiveInteger(request.query.limit, 20, 100);
  const filter = {
    $or: [{ owner: request.user._id }, { "members.user": request.user._id }],
    status: status ?? "active",
  };
  const [projects, total] = await Promise.all([
    Project.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("owner", "name email")
      .populate("members.user", "name email"),
    Project.countDocuments(filter),
  ]);

  response.json({
    data: projects.map(serializeProject),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}

export async function createProject(request, response) {
  const input = validateProjectCreate(request.body);
  const project = await Project.create({
    ...input,
    owner: request.user._id,
    members: [],
    status: "active",
  });
  await project.populate("owner", "name email");
  await recordActivity({
    project: project._id,
    actor: request.user._id,
    type: "project_created",
    summary: `Created project: ${project.name}`,
  });
  response.status(201).json({ data: serializeProject(project) });
}

export async function getProject(request, response) {
  validateProjectId(request.params.projectId);
  const project = await findAccessibleProject(request.params.projectId, request.user._id);
  response.json({ data: serializeProject(project) });
}

export async function updateProject(request, response) {
  validateProjectId(request.params.projectId);
  const project = await findAccessibleProject(request.params.projectId, request.user._id);
  requireProjectManager(project, request.user._id);
  const updates = validateProjectUpdate(request.body, project);
  if (updates.status === "archived") {
    requireProjectOwner(project, request.user._id);
  }
  Object.assign(project, updates);
  await project.save();
  await recordActivity({
    project: project._id,
    actor: request.user._id,
    type: "project_updated",
    summary: `Updated project: ${project.name}`,
    metadata: { changedFields: Object.keys(updates) },
  });
  response.json({ data: serializeProject(project) });
}

export async function archiveProject(request, response) {
  validateProjectId(request.params.projectId);
  const project = await findAccessibleProject(request.params.projectId, request.user._id);
  requireProjectOwner(project, request.user._id);
  project.status = "archived";
  await project.save();
  await recordActivity({
    project: project._id,
    actor: request.user._id,
    type: "project_archived",
    summary: `Archived project: ${project.name}`,
  });
  response.status(204).end();
}

export async function addMember(request, response) {
  validateProjectId(request.params.projectId);
  const project = await findAccessibleProject(request.params.projectId, request.user._id);
  requireProjectManager(project, request.user._id);
  const { email, role } = validateMember(request.body);
  const member = await addProjectMember(project, email, role);
  await recordActivity({
    project: project._id,
    actor: request.user._id,
    type: "member_added",
    summary: `Added project member: ${member.user.name}`,
    metadata: { changedFields: ["members"] },
  });
  response.status(201).json({
    data: {
      user: {
        id: member.user._id.toString(),
        name: member.user.name,
        email: member.user.email,
      },
      role: member.role,
    },
  });
}

export async function updateMemberRole(request, response) {
  validateProjectId(request.params.projectId);
  validateUserId(request.params.userId);

  const project = await findAccessibleProject(request.params.projectId, request.user._id);
  requireProjectManager(project, request.user._id);
  const userId = request.params.userId;
  if (project.owner._id.toString() === userId) {
    throw new ApiError(400, "The project owner's role cannot be changed", "VALIDATION_ERROR");
  }
  const member = project.members.find((entry) => entry.user._id.toString() === userId);
  if (!member) throw new ApiError(404, "Project member not found", "NOT_FOUND");

  member.role = validateMemberRole(request.body);
  await project.save();
  await recordActivity({
    project: project._id,
    actor: request.user._id,
    type: "member_role_changed",
    summary: `Updated project role: ${member.user.name}`,
    metadata: { changedFields: ["members.role"] },
  });
  response.json({
    data: {
      user: {
        id: member.user._id.toString(),
        name: member.user.name,
        email: member.user.email,
      },
      role: member.role,
    },
  });
}

export async function removeMember(request, response) {
  validateProjectId(request.params.projectId);
  validateUserId(request.params.userId);

  const project = await findAccessibleProject(request.params.projectId, request.user._id);
  requireProjectManager(project, request.user._id);
  const userId = request.params.userId;
  if (project.owner._id.toString() === userId) {
    throw new ApiError(400, "The project owner cannot be removed", "VALIDATION_ERROR");
  }
  const removedMember = project.members.find((entry) => entry.user._id.toString() === userId);
  const originalCount = project.members.length;
  project.members = project.members.filter((entry) => entry.user._id.toString() !== userId);
  if (project.members.length === originalCount) {
    throw new ApiError(404, "Project member not found", "NOT_FOUND");
  }
  await project.save();
  await recordActivity({
    project: project._id,
    actor: request.user._id,
    type: "member_removed",
    summary: `Removed project member: ${removedMember.user.name}`,
    metadata: { changedFields: ["members"] },
  });
  response.status(204).end();
}

function parsePositiveInteger(value, defaultValue, maximum) {
  if (value === undefined) return defaultValue;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new ApiError(400, "Pagination values must be positive integers", "VALIDATION_ERROR");
  }
  return Math.min(parsed, maximum);
}
