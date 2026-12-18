import mockMongoose from "mongoose";
import request from "supertest";

const mockUsers = [];
const mockProjects = [];
const mockTasks = [];
const mockActivities = [];
const mockAuthAttempts = new Map();
let mockActivityFailure = false;
const allowedOrigin = "http://localhost:5173";

jest.mock("../src/models/User.js", () => {
  function userQuery(user) {
    return {
      select: async () => user,
      then: (resolve, reject) => Promise.resolve(user).then(resolve, reject),
    };
  }

  class MockUser {
    constructor(fields) {
      Object.assign(this, fields);
      this._id = new mockMongoose.Types.ObjectId();
      this.createdAt = new Date();
    }

    static async create(fields) {
      if (mockUsers.some((user) => user.email === fields.email)) {
        const error = new Error("Duplicate email");
        error.code = 11000;
        throw error;
      }
      const user = new MockUser(fields);
      mockUsers.push(user);
      return user;
    }

    static findOne(filter) {
      const user = mockUsers.find((candidate) => candidate.email === filter.email) ?? null;
      return userQuery(user);
    }

    static findById(id) {
      const user = mockUsers.find((candidate) => candidate._id.toString() === id.toString()) ?? null;
      return userQuery(user);
    }

    async save() {
      return this;
    }
  }

  return { User: MockUser };
});

jest.mock("../src/models/Project.js", () => {
  function idMatches(left, right) {
    const leftId = left?._id ?? left;
    const rightId = right?._id ?? right;
    return leftId?.toString() === rightId?.toString();
  }

  function populateMembers(project) {
    project.members = project.members.map((member) => {
      if (member.user?.name) return member;
      const userId = member.user?._id ?? member.user;
      const user = mockUsers.find((candidate) => idMatches(candidate._id, userId));
      return { ...member, user };
    });
    return project;
  }

  class MockProject {
    constructor(fields) {
      Object.assign(this, fields);
      this._id = new mockMongoose.Types.ObjectId();
      this.createdAt = new Date();
      this.updatedAt = this.createdAt;
    }

    static async create(fields) {
      const owner = mockUsers.find((user) => idMatches(user._id, fields.owner));
      const project = new MockProject({ ...fields, owner, members: [] });
      mockProjects.push(project);
      return project;
    }

    static find(filter) {
      const matching = mockProjects.filter(
        (project) =>
          (filter.status === undefined || project.status === filter.status) &&
          filter.$or.some((condition) => {
            if (condition.owner) return idMatches(project.owner._id, condition.owner);
            return project.members.some((member) =>
              idMatches(member.user?._id ?? member.user, condition["members.user"]),
            );
          }),
      );
      let skip = 0;
      let limit = matching.length;
      const query = {
        sort: () => query,
        skip: (value) => {
          skip = value;
          return query;
        },
        limit: (value) => {
          limit = value;
          return query;
        },
        populate: () => query,
        then: (resolve, reject) =>
          Promise.resolve(matching.slice(skip, skip + limit).map(populateMembers)).then(resolve, reject),
      };
      return query;
    }

    static countDocuments(filter) {
      return Promise.resolve(
        mockProjects.filter(
          (project) =>
            (filter.status === undefined || project.status === filter.status) &&
            filter.$or.some((condition) => {
              if (condition.owner) return idMatches(project.owner._id, condition.owner);
              return project.members.some((member) =>
                idMatches(member.user?._id ?? member.user, condition["members.user"]),
              );
            }),
        ).length,
      );
    }

    static findOne(filter) {
      const project =
        mockProjects.find(
          (candidate) =>
            idMatches(candidate._id, filter._id) &&
            filter.$or.some((condition) => {
              if (condition.owner) return idMatches(candidate.owner._id, condition.owner);
              return candidate.members.some((member) =>
                idMatches(member.user?._id ?? member.user, condition["members.user"]),
              );
            }),
        ) ?? null;
      const query = {
        populate: () => query,
        then: (resolve, reject) =>
          Promise.resolve(project ? populateMembers(project) : null).then(resolve, reject),
      };
      return query;
    }

    async populate() {
      populateMembers(this);
      return this;
    }

    async save() {
      if (!mockProjects.includes(this)) mockProjects.push(this);
      this.updatedAt = new Date();
      return this;
    }
  }

  return { Project: MockProject };
});

jest.mock("../src/models/AuthAttempt.js", () => ({
  AuthAttempt: {
    findOneAndUpdate: async ({ key }) => {
      const count = (mockAuthAttempts.get(key) ?? 0) + 1;
      mockAuthAttempts.set(key, count);
      return { key, count };
    },
  },
}));

jest.mock("../src/models/Task.js", () => {
  function idMatches(left, right) {
    const leftId = left?._id ?? left;
    const rightId = right?._id ?? right;
    return leftId?.toString() === rightId?.toString();
  }

  function populateTask(task, paths) {
    for (const path of paths) {
      if (path === "assignee" && task.assignee && !task.assignee.name) {
        const userId = task.assignee._id ?? task.assignee;
        task.assignee = mockUsers.find((user) => idMatches(user._id, userId)) ?? null;
      }
      if (path === "createdBy" && task.createdBy && !task.createdBy.name) {
        const userId = task.createdBy._id ?? task.createdBy;
        task.createdBy = mockUsers.find((user) => idMatches(user._id, userId)) ?? null;
      }
    }
    return task;
  }

  function taskQuery(value, paths = []) {
    let skip = 0;
    let limit = Array.isArray(value) ? value.length : undefined;
    const query = {
      populate: (path) => {
        paths.push(path);
        return query;
      },
      sort: () => query,
      skip: (offset) => {
        skip = offset;
        return query;
      },
      limit: (size) => {
        limit = size;
        return query;
      },
      then: (resolve, reject) => {
        const result = Array.isArray(value)
          ? value.slice(skip, skip + limit).map((task) => populateTask(task, paths))
          : value
            ? populateTask(value, paths)
            : null;
        return Promise.resolve(result).then(resolve, reject);
      },
    };
    return query;
  }

  function matches(task, filter) {
    if (filter.project && (filter.project.$in
      ? !filter.project.$in.some((projectId) => idMatches(task.project, projectId))
      : !idMatches(task.project, filter.project))) return false;
    if (filter.status && task.status !== filter.status) return false;
    if (filter.priority && task.priority !== filter.priority) return false;
    if (filter.assignee !== undefined && !idMatches(task.assignee, filter.assignee)) return false;
    if (filter.dueDate?.$lte && (!task.dueDate || task.dueDate > filter.dueDate.$lte)) return false;
    if (filter.dueDate?.$gte && (!task.dueDate || task.dueDate < filter.dueDate.$gte)) return false;
    return true;
  }

  class MockTask {
    constructor(fields) {
      Object.assign(this, fields);
      this._id = new mockMongoose.Types.ObjectId();
      this.createdAt = new Date();
      this.updatedAt = this.createdAt;
    }

    static async create(fields) {
      const task = new MockTask(fields);
      mockTasks.push(task);
      return task;
    }

    static find(filter) {
      return taskQuery(mockTasks.filter((task) => matches(task, filter)));
    }

    static countDocuments(filter) {
      return Promise.resolve(mockTasks.filter((task) => matches(task, filter)).length);
    }

    static findById(id) {
      return taskQuery(mockTasks.find((task) => idMatches(task._id, id)) ?? null);
    }

    async populate(path) {
      populateTask(this, [path]);
      return this;
    }

    async save() {
      this.updatedAt = new Date();
      return this;
    }

    async deleteOne() {
      const index = mockTasks.indexOf(this);
      if (index >= 0) mockTasks.splice(index, 1);
    }
  }

  return { Task: MockTask };
});

jest.mock("../src/models/Activity.js", () => {
  function idMatches(left, right) {
    const leftId = left?._id ?? left;
    const rightId = right?._id ?? right;
    return leftId?.toString() === rightId?.toString();
  }

  function populateActivity(activity, paths) {
    for (const path of paths) {
      if (path === "actor" && activity.actor && !activity.actor.name) {
        const userId = activity.actor._id ?? activity.actor;
        activity.actor = mockUsers.find((user) => idMatches(user._id, userId)) ?? null;
      }
      if (path === "task" && activity.task && !activity.task.title) {
        const taskId = activity.task._id ?? activity.task;
        activity.task = mockTasks.find((task) => idMatches(task._id, taskId)) ?? null;
      }
    }
    return activity;
  }

  function activityQuery(activities) {
    let skip = 0;
    let limit = activities.length;
    const paths = [];
    const query = {
      sort: () => query,
      skip: (offset) => {
        skip = offset;
        return query;
      },
      limit: (size) => {
        limit = size;
        return query;
      },
      populate: (path) => {
        paths.push(path);
        return query;
      },
      then: (resolve, reject) =>
        Promise.resolve(
          activities
            .slice()
            .reverse()
            .slice(skip, skip + limit)
            .map((activity) => populateActivity(activity, paths)),
        ).then(resolve, reject),
    };
    return query;
  }

  class MockActivity {
    static async create(fields) {
      if (mockActivityFailure) throw new Error("Activity store unavailable");
      const activity = {
        ...fields,
        _id: new mockMongoose.Types.ObjectId(),
        createdAt: new Date(),
      };
      mockActivities.push(activity);
      return activity;
    }

    static find({ project }) {
      return activityQuery(
        mockActivities.filter((activity) => project.$in
          ? project.$in.some((projectId) => idMatches(activity.project, projectId))
          : idMatches(activity.project, project)),
      );
    }

    static countDocuments({ project }) {
      return Promise.resolve(
        mockActivities.filter((activity) => project.$in
          ? project.$in.some((projectId) => idMatches(activity.project, projectId))
          : idMatches(activity.project, project)).length,
      );
    }
  }

  return { Activity: MockActivity };
});

import { app } from "../src/app.js";

function csrfToken(response) {
  const cookie = response.headers["set-cookie"].find((value) => value.startsWith("teamflow_csrf="));
  return decodeURIComponent(cookie.split(";")[0].split("=")[1]);
}

async function register(agent, name, email) {
  const response = await agent
    .post("/api/v1/auth/register")
    .set("Origin", allowedOrigin)
    .send({ name, email, password: "correct-horse-battery" });
  return { response, csrf: csrfToken(response) };
}

beforeEach(() => {
  mockUsers.length = 0;
  mockProjects.length = 0;
  mockTasks.length = 0;
  mockActivities.length = 0;
  mockAuthAttempts.clear();
  mockActivityFailure = false;
});

describe("authentication and project access", () => {
  it("provides scoped dashboard statistics, deadlines, project members, and activity", async () => {
    const owner = request.agent(app);
    const ownerSession = await register(owner, "Dashboard Owner", "dashboard-owner@example.com");
    const outsider = request.agent(app);
    await register(outsider, "Dashboard Outsider", "dashboard-outsider@example.com");
    const projectResponse = await owner
      .post("/api/v1/projects")
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({ name: "Visible dashboard project" });
    const projectId = projectResponse.body.data.id;
    await owner
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({ title: "Upcoming task", priority: "high", dueDate: "2027-01-15T00:00:00.000Z" });

    const response = await owner.get("/api/v1/dashboard");
    expect(response.status).toBe(200);
    expect(response.body.data.stats).toMatchObject({
      totalProjects: 1,
      activeProjects: 1,
      totalTasks: 1,
      completedTasks: 0,
      pendingTasks: 1,
      tasksByStatus: { todo: 1, in_progress: 0, in_review: 0, done: 0 },
      tasksByPriority: { low: 0, medium: 0, high: 1 },
    });
    expect(response.body.data.upcomingTasks[0].title).toBe("Upcoming task");
    expect(response.body.data.recentProjects[0].name).toBe("Visible dashboard project");
    expect(response.body.data.activities.map((activity) => activity.type)).toEqual(
      expect.arrayContaining(["project_created", "task_created"]),
    );
    const hidden = await outsider.get("/api/v1/dashboard");
    expect(hidden.body.data.stats.totalProjects).toBe(0);
    expect(hidden.body.data.activities).toHaveLength(0);
    expect(hidden.body.data.upcomingTasks).toHaveLength(0);
  });

  it("registers securely, supports login and /me, and clears the session on logout", async () => {
    const agent = request.agent(app);
    const registered = await register(agent, "Owner One", "OWNER@example.com");

    expect(registered.response.status).toBe(201);
    expect(registered.response.body.data.email).toBe("owner@example.com");
    expect(registered.response.body.data).not.toHaveProperty("passwordHash");
    expect(mockUsers[0].passwordHash).not.toBe("correct-horse-battery");
    const issuedCookies = registered.response.headers["set-cookie"];
    const authCookie = issuedCookies.find((value) => value.startsWith("teamflow_token="));
    expect(authCookie).toMatch(/HttpOnly/i);
    expect(authCookie).toMatch(/SameSite=Lax/i);
    expect(authCookie).toMatch(/Path=\//i);
    expect(issuedCookies.find((value) => value.startsWith("teamflow_csrf="))).not.toMatch(/HttpOnly/i);
    expect((await agent.get("/api/v1/auth/me")).status).toBe(200);
    expect(
      (
        await agent
          .patch("/api/v1/users/me")
          .set("Origin", allowedOrigin)
          .set("x-csrf-token", registered.csrf)
          .send({ name: "Owner Updated" })
      ).body.data.name,
    ).toBe("Owner Updated");

    const failedLogin = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", allowedOrigin)
      .send({ email: "owner@example.com", password: "incorrect-password" });
    expect(failedLogin.status).toBe(401);
    expect(failedLogin.body.error.code).toBe("INVALID_CREDENTIALS");
    expect((await request(app).get("/api/v1/auth/me").set("Cookie", "teamflow_token=invalid.token.value")).status).toBe(401);

    const badCsrf = await agent
      .patch("/api/v1/users/me")
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", "incorrect-token")
      .send({ name: "Should not update" });
    expect(badCsrf.status).toBe(403);
    expect(badCsrf.body.error.code).toBe("CSRF_INVALID");

    const loginAgent = request.agent(app);
    const successfulLogin = await loginAgent
      .post("/api/v1/auth/login")
      .set("Origin", allowedOrigin)
      .send({ email: "owner@example.com", password: "correct-horse-battery" });
    expect(successfulLogin.status).toBe(200);
    expect((await loginAgent.get("/api/v1/auth/me")).status).toBe(200);

    expect(
      (
        await agent
          .post("/api/v1/auth/logout")
          .set("Origin", allowedOrigin)
          .set("x-csrf-token", registered.csrf)
      ).status,
    ).toBe(204);
    expect((await agent.get("/api/v1/auth/me")).status).toBe(401);
  });

  it("isolates projects by membership, restricts writes, and archives projects", async () => {
    const owner = request.agent(app);
    const ownerSession = await register(owner, "Owner", "owner@example.com");
    const member = request.agent(app);
    const memberSession = await register(member, "Member", "member@example.com");
    const outsider = request.agent(app);
    await register(outsider, "Outsider", "outsider@example.com");

    const created = await owner
      .post("/api/v1/projects")
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({ name: "Assessment Project", description: "Team work" });
    expect(created.status).toBe(201);
    const projectId = created.body.data.id;

    const addMember = await owner
      .post(`/api/v1/projects/${projectId}/members`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({ email: "member@example.com", role: "member" });
    expect(addMember.status).toBe(201);
    const memberId = addMember.body.data.user.id;

    expect((await member.get(`/api/v1/projects/${projectId}`)).status).toBe(200);
    expect(
      (
        await member
          .patch(`/api/v1/projects/${projectId}`)
          .set("Origin", allowedOrigin)
          .set("x-csrf-token", memberSession.csrf)
          .send({ name: "Unauthorized Rename" })
      ).status,
    ).toBe(403);
    expect((await outsider.get(`/api/v1/projects/${projectId}`)).status).toBe(404);
    expect((await outsider.get("/api/v1/projects")).body.data).toHaveLength(0);

    const promoteMember = await owner
      .patch(`/api/v1/projects/${projectId}/members/${memberId}`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({ role: "admin" });
    expect(promoteMember.status).toBe(200);
    expect(
      (
        await member
          .patch(`/api/v1/projects/${projectId}`)
          .set("Origin", allowedOrigin)
          .set("x-csrf-token", memberSession.csrf)
          .send({ name: "Admin Rename" })
      ).status,
    ).toBe(200);
    expect(
      (
        await member
          .delete(`/api/v1/projects/${projectId}`)
          .set("Origin", allowedOrigin)
          .set("x-csrf-token", memberSession.csrf)
      ).status,
    ).toBe(403);
    expect(
      (
        await member
          .patch(`/api/v1/projects/${projectId}`)
          .set("Origin", allowedOrigin)
          .set("x-csrf-token", memberSession.csrf)
          .send({ status: "archived" })
      ).status,
    ).toBe(403);
    expect(
      (
        await owner
          .delete(`/api/v1/projects/${projectId}/members/${memberId}`)
          .set("Origin", allowedOrigin)
          .set("x-csrf-token", ownerSession.csrf)
      ).status,
    ).toBe(204);
    expect((await member.get(`/api/v1/projects/${projectId}`)).status).toBe(404);

    const archive = await owner
      .delete(`/api/v1/projects/${projectId}`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf);
    expect(archive.status).toBe(204);
    expect((await owner.get("/api/v1/projects")).body.data).toHaveLength(0);
    expect((await owner.get("/api/v1/projects?status=archived")).body.data).toHaveLength(1);
  });

  it("rejects missing CSRF tokens, invalid project input, and unsupported origins", async () => {
    const owner = request.agent(app);
    await register(owner, "Owner", "owner@example.com");

    expect(
      (
        await owner.post("/api/v1/projects").send({ name: "No token" })
      ).status,
    ).toBe(403);
    expect(
      (
        await owner
          .post("/api/v1/projects")
          .set("Origin", "https://attacker.example")
          .send({ name: "Wrong origin" })
      ).status,
    ).toBe(403);

    const login = await request(app)
      .post("/api/v1/auth/register")
      .set("Origin", allowedOrigin)
      .send({ name: "Invalid", email: "not-an-email", password: "short" });
    expect(login.status).toBe(400);
    expect(login.body.error.code).toBe("VALIDATION_ERROR");

    const nullBody = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", allowedOrigin)
      .send(null);
    expect(nullBody.status).toBe(400);
  });

  it("limits repeated authentication attempts within the configured window", async () => {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const response = await request(app)
        .post("/api/v1/auth/login")
        .set("Origin", allowedOrigin)
        .send({ email: "invalid", password: "x" });
      expect(response.status).toBe(400);
    }

    const limited = await request(app)
      .post("/api/v1/auth/login")
      .set("Origin", allowedOrigin)
      .send({ email: "invalid", password: "x" });
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe("RATE_LIMITED");
  });

  it("creates, filters, assigns, updates, deletes, and records task activity", async () => {
    const owner = request.agent(app);
    const ownerSession = await register(owner, "Owner", "owner@example.com");
    const member = request.agent(app);
    const memberSession = await register(member, "Member", "member@example.com");
    const bystander = request.agent(app);
    const bystanderSession = await register(bystander, "Bystander", "bystander@example.com");
    const outsider = request.agent(app);
    const outsiderSession = await register(outsider, "Outsider", "outsider@example.com");

    const projectResponse = await owner
      .post("/api/v1/projects")
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({ name: "Task Project" });
    const projectId = projectResponse.body.data.id;
    await owner
      .post(`/api/v1/projects/${projectId}/members`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({ email: "member@example.com" });
    await owner
      .post(`/api/v1/projects/${projectId}/members`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({ email: "bystander@example.com" });

    const created = await owner
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({
        title: "Prepare assessment",
        description: "Complete the project workflow",
        priority: "high",
        assignee: mockUsers.find((user) => user.email === "member@example.com")._id.toString(),
        dueDate: "2027-01-15T00:00:00.000Z",
      });
    expect(created.status).toBe(201);
    expect(created.body.data.status).toBe("todo");
    expect(created.body.data.assignee.email).toBe("member@example.com");
    const taskId = created.body.data.id;
    expect((await owner.get("/api/v1/projects/not-an-object-id/tasks")).status).toBe(400);
    expect((await owner.get("/api/v1/tasks/not-an-object-id")).status).toBe(400);

    const outsiderAssignment = await owner
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({
        title: "Invalid assignment",
        assignee: mockUsers.find((user) => user.email === "outsider@example.com")._id.toString(),
      });
    expect(outsiderAssignment.status).toBe(400);

    expect((await outsider.get(`/api/v1/tasks/${taskId}`)).status).toBe(404);
    const forbiddenEdit = await bystander
      .patch(`/api/v1/tasks/${taskId}/status`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", bystanderSession.csrf)
      .send({ status: "done" });
    expect(forbiddenEdit.status).toBe(403);
    const statusChange = await member
      .patch(`/api/v1/tasks/${taskId}/status`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", memberSession.csrf)
      .send({ status: "in_progress" });
    expect(statusChange.status).toBe(200);
    expect(statusChange.body.data.status).toBe("in_progress");

    const filtered = await member.get(
      `/api/v1/projects/${projectId}/tasks?status=in_progress&priority=high&assignee=${created.body.data.assignee.id}`,
    );
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.pagination.total).toBe(1);

    const invalidFilter = await member.get(
      `/api/v1/projects/${projectId}/tasks?status=finished`,
    );
    expect(invalidFilter.status).toBe(400);
    const activityResponse = await owner.get(`/api/v1/projects/${projectId}/activities`);
    expect(activityResponse.status).toBe(200);
    expect(activityResponse.body.data.map((activity) => activity.type)).toEqual(
      expect.arrayContaining([
        "project_created",
        "member_added",
        "task_created",
        "task_status_changed",
      ]),
    );

    const deleteResponse = await member
      .delete(`/api/v1/tasks/${taskId}`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", memberSession.csrf);
    expect(deleteResponse.status).toBe(204);
    expect((await owner.get(`/api/v1/tasks/${taskId}`)).status).toBe(404);
    expect((await owner.get(`/api/v1/projects/${projectId}/activities`)).body.data[0].type).toBe(
      "task_deleted",
    );
    expect(outsiderSession.response.status).toBe(201);
  });

  it("reports when a saved task change cannot be written to activity history", async () => {
    const owner = request.agent(app);
    const ownerSession = await register(owner, "Owner", "owner@example.com");
    const projectResponse = await owner
      .post("/api/v1/projects")
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({ name: "Activity Failure Project" });
    const projectId = projectResponse.body.data.id;

    mockActivityFailure = true;
    const failedResponse = await owner
      .post(`/api/v1/projects/${projectId}/tasks`)
      .set("Origin", allowedOrigin)
      .set("x-csrf-token", ownerSession.csrf)
      .send({ title: "Persisted task" });
    expect(failedResponse.status).toBe(503);
    expect(failedResponse.body.error.code).toBe("ACTIVITY_RECORDING_FAILED");
    expect(failedResponse.body.error.message).toMatch(/change was saved/i);

    mockActivityFailure = false;
    const tasksResponse = await owner.get(`/api/v1/projects/${projectId}/tasks`);
    expect(tasksResponse.body.data.map((task) => task.title)).toContain("Persisted task");
  });
});
