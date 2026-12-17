import mongoose from "mongoose";

const authAttemptSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    count: { type: Number, required: true, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

authAttemptSchema.index({ key: 1 }, { unique: true });
authAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AuthAttempt = mongoose.model("AuthAttempt", authAttemptSchema);
