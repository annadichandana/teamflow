import { Router } from "express";
import { updateCurrentUser } from "../controllers/user.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireCsrf } from "../middleware/csrf.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.patch("/me", authenticate, requireCsrf, asyncHandler(updateCurrentUser));

export default router;
