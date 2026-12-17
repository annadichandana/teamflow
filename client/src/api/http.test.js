import { apiRequest } from "./http.js";

describe("apiRequest session handling", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("notifies the app when an authenticated API request returns 401", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 401,
      ok: false,
      json: async () => ({ error: { code: "UNAUTHENTICATED", message: "Sign in required" } }),
    });
    const handler = jest.fn();
    window.addEventListener("teamflow:unauthorized", handler);

    await expect(apiRequest("/projects")).rejects.toMatchObject({ status: 401 });

    window.removeEventListener("teamflow:unauthorized", handler);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("does not treat invalid login credentials as an expired session", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      status: 401,
      ok: false,
      json: async () => ({ error: { code: "INVALID_CREDENTIALS", message: "Invalid credentials" } }),
    });
    const handler = jest.fn();
    window.addEventListener("teamflow:unauthorized", handler);

    await expect(apiRequest("/auth/login", { method: "POST", body: { email: "a@example.com", password: "wrong" } }))
      .rejects.toMatchObject({ status: 401 });

    window.removeEventListener("teamflow:unauthorized", handler);
    expect(handler).not.toHaveBeenCalled();
  });
});
