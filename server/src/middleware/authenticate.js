import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const authenticate = asyncHandler(async (request, _response, next) => {
  const token = request.cookies?.teamflow_token;
  if (!token || !env.jwtSecret) {
    throw new ApiError(401, "Authentication required", "UNAUTHENTICATED");
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw new ApiError(401, "Authentication required", "UNAUTHENTICATED");
  }

  if (!payload || typeof payload === "string" || typeof payload.sub !== "string") {
    throw new ApiError(401, "Authentication required", "UNAUTHENTICATED");
  }

  const user = await User.findById(payload.sub).select("_id name email");
  if (!user) {
    throw new ApiError(401, "Authentication required", "UNAUTHENTICATED");
  }

  request.user = user;
  next();
});
