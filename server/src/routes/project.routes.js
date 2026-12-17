import { Router } from "express";
import {
  addMember,
  archiveProject,
  createProject,
  getProject,
  listProjects,
  removeMember,
  updateMemberRole,
  updateProject,
} from "../controllers/project.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireCsrf } from "../middleware/csrf.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.use(authenticate);
router.get("/", asyncHandler(listProjects));
router.post("/", requireCsrf, asyncHandler(createProject));
router.get("/:projectId", asyncHandler(getProject));
router.patch("/:projectId", requireCsrf, asyncHandler(updateProject));
router.delete("/:projectId", requireCsrf, asyncHandler(archiveProject));
router.post("/:projectId/members", requireCsrf, asyncHandler(addMember));
router.patch("/:projectId/members/:userId", requireCsrf, asyncHandler(updateMemberRole));
router.delete("/:projectId/members/:userId", requireCsrf, asyncHandler(removeMember));

export default router;
