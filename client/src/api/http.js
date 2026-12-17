function readCookie(name) {
  const prefix = `${name}=`;
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : "";
}

export async function apiRequest(path, { method = "GET", body, signal } = {}) {
  const headers = { Accept: "application/json" };
  const normalizedMethod = method.toUpperCase();
  const hasBody = body !== undefined;

  if (hasBody) headers["Content-Type"] = "application/json";
  if (!["GET", "HEAD", "OPTIONS"].includes(normalizedMethod)) {
    const csrfToken = readCookie("teamflow_csrf");
    if (csrfToken) headers["x-csrf-token"] = csrfToken;
  }

  let response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method: normalizedMethod,
      credentials: "include",
      headers,
      body: hasBody ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Unable to reach TeamFlow. Check your connection and try again.");
  }

  if (
    response.status === 401 &&
    !["/auth/me", "/auth/login", "/auth/register"].includes(path)
  ) {
    window.dispatchEvent(new Event("teamflow:unauthorized"));
  }

  if (response.status === 204) return null;

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    const error = new Error(payload?.error?.message ?? "The request could not be completed.");
    error.status = response.status;
    error.code = payload?.error?.code;
    throw error;
  }

  return payload;
}
