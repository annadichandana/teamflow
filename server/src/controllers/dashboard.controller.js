import { Activity } from "../models/Activity.js";
import { Project } from "../models/Project.js";
import { Task } from "../models/Task.js";
import { serializeActivity } from "../services/activity.service.js";
import { serializeProject } from "../services/project.service.js";
import { serializeTask } from "../services/task.service.js";

const taskStatuses = ["todo", "in_progress", "in_review", "done"];
const priorities = ["low", "medium", "high"];

export async function getDashboard(request, response) {
  const access = { $or: [{ owner: request.user._id }, { "members.user": request.user._id }] };
  const projects = await Project.find(access)
    .sort({ updatedAt: -1 })
    .populate("owner", "name email")
    .populate("members.user", "name email");
  const projectIds = projects.map((project) => project._id);
  const tasks = projectIds.length
    ? await Task.find({ project: { $in: projectIds } })
      .sort({ updatedAt: -1 })
      .populate("assignee", "name email")
      .populate("createdBy", "name email")
    : [];
  const activities = projectIds.length
    ? await Activity.find({ project: { $in: projectIds } })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("actor", "name email")
      .populate("task", "title")
    : [];

  const now = new Date();
  const upcomingTasks = tasks
    .filter((task) => task.dueDate && new Date(task.dueDate) >= now && task.status !== "done")
    .sort((left, right) => new Date(left.dueDate) - new Date(right.dueDate))
    .slice(0, 8);
  const projectNames = new Map(projects.map((project) => [project._id.toString(), project.name]));
  const statusCounts = Object.fromEntries(taskStatuses.map((status) => [status, 0]));
  const priorityCounts = Object.fromEntries(priorities.map((priority) => [priority, 0]));
  tasks.forEach((task) => {
    statusCounts[task.status] = (statusCounts[task.status] ?? 0) + 1;
    priorityCounts[task.priority] = (priorityCounts[task.priority] ?? 0) + 1;
  });

  response.json({
    data: {
      stats: {
        totalProjects: projects.length,
        activeProjects: projects.filter((project) => project.status === "active").length,
        totalTasks: tasks.length,
        completedTasks: statusCounts.done,
        pendingTasks: tasks.length - statusCounts.done,
        tasksByStatus: statusCounts,
        tasksByPriority: priorityCounts,
      },
      upcomingTasks: upcomingTasks.map((task) => ({
        ...serializeTask(task),
        projectName: projectNames.get(task.project._id ? task.project._id.toString() : task.project.toString()),
      })),
      recentProjects: projects.slice(0, 6).map(serializeProject),
      activities: activities.map((activity) => ({
        ...serializeActivity(activity),
        projectName: projectNames.get(activity.project.toString()),
      })),
    },
  });
}
