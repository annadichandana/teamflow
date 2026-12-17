import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { publicUser } from "../services/auth.service.js";

export async function updateCurrentUser(request, response) {
  const name = typeof request.body?.name === "string" ? request.body.name.trim() : "";
  if (!name || name.length > 80 || Object.keys(request.body ?? {}).some((key) => key !== "name")) {
    throw new ApiError(400, "Name is required and must be at most 80 characters", "VALIDATION_ERROR");
  }

  const user = await User.findById(request.user._id);
  if (!user) throw new ApiError(401, "Authentication required", "UNAUTHENTICATED");

  user.name = name;
  await user.save();
  response.json({ data: publicUser(user) });
}
