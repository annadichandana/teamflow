import { Router } from "express";
import {
  createTask,
  deleteTask,
  getTask,
  listProjectActivities,
  listProjectTasks,
  updateTask,
  updateTaskStatus,
} from "../controllers/task.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireCsrf } from "../middleware/csrf.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.get("/projects/:projectId/tasks", authenticate, asyncHandler(listProjectTasks));
router.post("/projects/:projectId/tasks", authenticate, requireCsrf, asyncHandler(createTask));
router.get("/projects/:projectId/activities", authenticate, asyncHandler(listProjectActivities));
router.get("/tasks/:taskId", authenticate, asyncHandler(getTask));
router.patch("/tasks/:taskId", authenticate, requireCsrf, asyncHandler(updateTask));
router.patch("/tasks/:taskId/status", authenticate, requireCsrf, asyncHandler(updateTaskStatus));
router.delete("/tasks/:taskId", authenticate, requireCsrf, asyncHandler(deleteTask));

export default router;
