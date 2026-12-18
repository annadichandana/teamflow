import { ApiError } from "../utils/ApiError.js";

export function notFoundHandler(request, _response, next) {
  next(new ApiError(404, `Route not found: ${request.method} ${request.path}`, "NOT_FOUND"));
}

export function errorHandler(error, _request, response, _next) {
  const isDuplicate = error.code === 11000;
  const isMongooseValidation = error.name === "ValidationError";
  const isMalformedJson = error.type === "entity.parse.failed";
  const parserStatus = [400, 413].includes(error.status) ? error.status : undefined;
  let statusCode = 500;
  let code = "INTERNAL_ERROR";

  if (error instanceof ApiError) {
    statusCode = error.statusCode;
    code = error.code;
  } else if (isDuplicate) {
    statusCode = 409;
    code = "CONFLICT";
  } else if (isMongooseValidation) {
    statusCode = 400;
    code = "VALIDATION_ERROR";
  } else if (isMalformedJson) {
    statusCode = 400;
    code = "VALIDATION_ERROR";
  } else if (parserStatus) {
    statusCode = parserStatus;
    code = parserStatus === 413 ? "PAYLOAD_TOO_LARGE" : "VALIDATION_ERROR";
  }

  const message = statusCode === 500
    ? "An unexpected error occurred"
    : isMalformedJson
      ? "Request body must contain valid JSON"
      : error.message;

  response.status(statusCode).json({ error: { code, message } });
}

