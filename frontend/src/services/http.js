import { clearTokens, getTokens, setTokens } from "./tokenStorage.js";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function messageFrom(body, status) {
  if (body && typeof body.detail === "string") return body.detail;
  if (body && Array.isArray(body.detail)) {
    return body.detail
      .map((item) => {
        const field = (item.loc || []).slice(1).join(" ");
        return field ? `${field}: ${item.msg}` : item.msg;
      })
      .join(". ");
  }
  return `Something went wrong (${status})`;
}

function buildUrl(path, params) {
  const url = new URL(path, BASE_URL);
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
  });
  return url.toString();
}

let refreshPromise = null;

function refreshAccess() {
  if (!refreshPromise) {
    const tokens = getTokens();
    refreshPromise = fetch(buildUrl("/auth/refresh"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: tokens?.refresh }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("refresh failed");
        const data = await response.json();
        setTokens({ ...tokens, access: data.access });
        return data.access;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function send(path, { method, body, params, auth }, accessOverride) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const access = accessOverride || getTokens()?.access;
  if (auth && access) headers.Authorization = `Bearer ${access}`;
  try {
    return await fetch(buildUrl(path, params), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check your connection and try again.", 0);
  }
}

export async function request(path, { method = "GET", body, params, auth = true } = {}) {
  const options = { method, body, params, auth };
  let response = await send(path, options);
  if (response.status === 401 && auth && getTokens()?.refresh) {
    try {
      const access = await refreshAccess();
      response = await send(path, options, access);
    } catch {
      clearTokens();
      window.dispatchEvent(new Event("bloom:session-expired"));
      throw new ApiError("Your session has expired. Please log in again.", 401);
    }
  }
  if (response.status === 204) return null;
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) throw new ApiError(messageFrom(data, response.status), response.status);
  return data;
}
