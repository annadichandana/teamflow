import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { verifyOrigin } from "./middleware/csrf.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import { getDashboard } from "./controllers/dashboard.controller.js";
import { authenticate } from "./middleware/authenticate.js";
import { asyncHandler } from "./utils/asyncHandler.js";
import projectRoutes from "./routes/project.routes.js";
import taskRoutes from "./routes/task.routes.js";
import userRoutes from "./routes/user.routes.js";

export const app = express();

app.disable("x-powered-by");
app.set("trust proxy", env.trustedProxyCidrs.length ? env.trustedProxyCidrs : false);
app.use(helmet());
app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/api/v1", verifyOrigin);

app.get("/api/v1/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use("/api/v1/auth", authRoutes);
app.get("/api/v1/dashboard", authenticate, asyncHandler(getDashboard));
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/projects", projectRoutes);
app.use("/api/v1", taskRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

