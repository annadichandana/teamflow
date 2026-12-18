import request from "supertest";
import { app } from "../src/app.js";

describe("API foundation", () => {
  it("reports a healthy API", async () => {
    const response = await request(app).get("/api/v1/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("returns a consistent not-found error", async () => {
    const response = await request(app).get("/api/v1/missing");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("rejects malformed JSON with a sanitized validation error", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", "http://localhost:5173")
      .set("Content-Type", "application/json")
      .send('{"password":"private-value", broken');

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual({
      code: "VALIDATION_ERROR",
      message: "Request body must contain valid JSON",
    });
    expect(JSON.stringify(response.body)).not.toContain("private-value");
  });

  it("does not expose internal error details", async () => {
    const { errorHandler } = await import("../src/middleware/errorHandler.js");
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    errorHandler(new Error("database password leaked"), {}, response, jest.fn());

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" },
    });
  });

  it("requires authentication on dashboard and project data endpoints", async () => {
    const endpoints = [
      ["GET", "/api/v1/auth/me"],
      ["GET", "/api/v1/dashboard"],
      ["GET", "/api/v1/projects"],
      ["GET", "/api/v1/projects/0123456789abcdef01234567/tasks"],
      ["GET", "/api/v1/projects/0123456789abcdef01234567/activities"],
      ["GET", "/api/v1/tasks/0123456789abcdef01234567"],
      ["PATCH", "/api/v1/users/me"],
    ];

    for (const [method, endpoint] of endpoints) {
      const pending = request(app)[method.toLowerCase()](endpoint);
      if (method !== "GET") pending.set("Origin", "http://localhost:5173").send({ name: "Alex" });
      const response = await pending;
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe("UNAUTHENTICATED");
    }
  });
});

