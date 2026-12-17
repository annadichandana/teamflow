import { createHash } from "node:crypto";
import { AuthAttempt } from "../models/AuthAttempt.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const windowMs = 15 * 60 * 1000;
const maxAttempts = 10;

export const authRateLimit = asyncHandler(async (request, _response, next) => {
  const now = Date.now();
  const window = Math.floor(now / windowMs);
  const ipHash = createHash("sha256").update(request.ip).digest("hex");
  const key = `${ipHash}:${window}`;
  const expiresAt = new Date((window + 2) * windowMs);
  const attempt = await AuthAttempt.findOneAndUpdate(
    { key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
    { new: true, upsert: true },
  );

  if (attempt.count > maxAttempts) {
    throw new ApiError(429, "Too many authentication attempts", "RATE_LIMITED");
  }
  next();
});
