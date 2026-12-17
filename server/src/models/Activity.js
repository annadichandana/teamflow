import mongoose from "mongoose";

const metadataSchema = new mongoose.Schema(
  {
    fromStatus: String,
    toStatus: String,
    changedFields: [String],
  },
  { _id: false },
);

const activitySchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: [
        "project_created",
        "project_updated",
        "project_archived",
        "member_added",
        "member_role_changed",
        "member_removed",
        "task_created",
        "task_updated",
        "task_status_changed",
        "task_deleted",
        "comment_added",
      ],
      required: true,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
    },
    summary: {
      type: String,
      required: true,
      maxlength: 300,
    },
    metadata: metadataSchema,
  },
  { timestamps: true },
);

activitySchema.index({ project: 1, createdAt: -1 });

export const Activity = mongoose.model("Activity", activitySchema);
