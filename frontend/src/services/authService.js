import { request } from "./http.js";

export const authService = {
  register: (body) => request("/auth/register", { method: "POST", body, auth: false }),
  login: (body) => request("/auth/login", { method: "POST", body, auth: false }),
  logout: (refresh) => request("/auth/logout", { method: "POST", body: { refresh }, auth: false }),
  me: () => request("/me"),
  updateMe: (body) => request("/me", { method: "PATCH", body }),
  changePassword: (body) => request("/me/change-password", { method: "POST", body }),
  deleteMe: () => request("/me", { method: "DELETE" }),
};
