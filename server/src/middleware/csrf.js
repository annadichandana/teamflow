import { timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export function verifyOrigin(request, _response, next) {
  const origin = request.get("origin");
  if (!safeMethods.has(request.method) && (!origin || origin !== env.clientOrigin)) {
    return next(new ApiError(403, "A valid request origin is required", "FORBIDDEN"));
  }
  return next();
}

export function requireCsrf(request, _response, next) {
  const cookieToken = request.cookies?.teamflow_csrf;
  const headerToken = request.get("x-csrf-token");
  if (!cookieToken || !headerToken) {
    return next(new ApiError(403, "CSRF token is required", "CSRF_INVALID"));
  }

  const cookieBuffer = Buffer.from(cookieToken);
  const headerBuffer = Buffer.from(headerToken);
  if (
    cookieBuffer.length !== headerBuffer.length ||
    !timingSafeEqual(cookieBuffer, headerBuffer)
  ) {
    return next(new ApiError(403, "CSRF token is invalid", "CSRF_INVALID"));
  }

  return next();
}
