import mongoose from "mongoose";

const memberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: ["admin", "member"],
      default: "member",
      required: true,
    },
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: "",
      maxlength: 5000,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    members: {
      type: [memberSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ["active", "completed", "archived"],
      default: "active",
      required: true,
    },
    startDate: Date,
    dueDate: Date,
  },
  { timestamps: true },
);

projectSchema.index({ "members.user": 1, status: 1, updatedAt: -1 });
projectSchema.index({ owner: 1, status: 1, updatedAt: -1 });

export const Project = mongoose.model("Project", projectSchema);
