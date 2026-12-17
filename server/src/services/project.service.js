import { Project } from "../models/Project.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";

const userSummary = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
});

export function serializeProject(project) {
  return {
    id: project._id.toString(),
    name: project.name,
    description: project.description,
    owner: userSummary(project.owner),
    members: project.members.map((member) => ({
      user: userSummary(member.user),
      role: member.role,
    })),
    status: project.status,
    startDate: project.startDate ?? null,
    dueDate: project.dueDate ?? null,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

export async function findAccessibleProject(projectId, userId) {
  const project = await Project.findOne({
    _id: projectId,
    $or: [{ owner: userId }, { "members.user": userId }],
  })
    .populate("owner", "name email")
    .populate("members.user", "name email");

  if (!project) {
    throw new ApiError(404, "Project not found", "NOT_FOUND");
  }
  return project;
}

export function requireProjectManager(project, userId) {
  if (project.owner._id.toString() === userId.toString()) return;
  const member = project.members.find(
    (entry) => entry.user._id.toString() === userId.toString(),
  );
  if (!member || member.role !== "admin") {
    throw new ApiError(403, "Project administrator access required", "FORBIDDEN");
  }
}

export function requireProjectOwner(project, userId) {
  if (project.owner._id.toString() !== userId.toString()) {
    throw new ApiError(403, "Project owner access required", "FORBIDDEN");
  }
}

export async function addProjectMember(project, email, role) {
  const user = await User.findOne({ email }).select("_id name email");
  if (!user) {
    throw new ApiError(404, "User not found", "NOT_FOUND");
  }
  if (user._id.toString() === project.owner._id.toString()) {
    throw new ApiError(400, "The project owner cannot be added as a member", "VALIDATION_ERROR");
  }

  const existing = project.members.find(
    (member) => member.user._id.toString() === user._id.toString(),
  );
  if (existing) {
    throw new ApiError(409, "User is already a project member", "MEMBER_EXISTS");
  }

  project.members.push({ user: user._id, role });
  await project.save();
  await project.populate("members.user", "name email");
  return project.members.find(
    (member) => member.user._id.toString() === user._id.toString(),
  );
}
