import { request } from "./http.js";

export const exerciseService = {
  list: (params) => request("/exercises", { params, auth: false }),
  create: (body) => request("/exercises", { method: "POST", body }),
  update: (id, body) => request(`/exercises/${id}`, { method: "PUT", body }),
  remove: (id) => request(`/exercises/${id}`, { method: "DELETE" }),
};
