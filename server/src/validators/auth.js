import { ApiError } from "../utils/ApiError.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function assertBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "A JSON object is required", "VALIDATION_ERROR");
  }
}

export function validateRegistration(body = {}) {
  assertBody(body);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!name || name.length > 80) {
    throw new ApiError(400, "Name is required and must be at most 80 characters", "VALIDATION_ERROR");
  }
  if (!emailPattern.test(email) || email.length > 254) {
    throw new ApiError(400, "A valid email is required", "VALIDATION_ERROR");
  }
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw new ApiError(400, "Password must be at least 8 characters and no more than 72 bytes", "VALIDATION_ERROR");
  }

  return { name, email, password };
}

export function validateLogin(body = {}) {
  assertBody(body);
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!emailPattern.test(email) || !password || Buffer.byteLength(password, "utf8") > 72) {
    throw new ApiError(400, "A valid email and password are required", "VALIDATION_ERROR");
  }

  return { email, password };
}
