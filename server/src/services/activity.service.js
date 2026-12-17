import { Activity } from "../models/Activity.js";
import { ApiError } from "../utils/ApiError.js";

export async function recordActivity({
  project,
  actor,
  type,
  task,
  summary,
  metadata,
}) {
  const activity = {
    project,
    actor,
    type,
    summary,
  };
  if (task) activity.task = task;
  if (metadata) activity.metadata = metadata;
  try {
    return await Activity.create(activity);
  } catch (error) {
    const failure = new ApiError(
      503,
      "The change was saved, but its activity event could not be recorded. Verify the current state before retrying.",
      "ACTIVITY_RECORDING_FAILED",
    );
    failure.cause = error;
    throw failure;
  }
}

export function serializeActivity(activity) {
  return {
    id: activity._id.toString(),
    project: activity.project.toString(),
    actor: {
      id: activity.actor._id.toString(),
      name: activity.actor.name,
      email: activity.actor.email,
    },
    type: activity.type,
    task: activity.task
      ? {
          id: activity.task._id.toString(),
          title: activity.task.title,
        }
      : null,
    summary: activity.summary,
    metadata: activity.metadata ?? null,
    createdAt: activity.createdAt,
  };
}
