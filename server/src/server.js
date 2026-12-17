import { app } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";

try {
  if (env.jwtSecret.length < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 characters");
  }

  await connectDatabase();
  app.listen(env.port, () => {
    console.log(`TeamFlow API listening on port ${env.port}`);
  });
} catch (error) {
  console.error("Failed to start TeamFlow API:", error.message);
  process.exitCode = 1;
}

