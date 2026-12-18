import { request } from "./http.js";

export const measurementService = {
  list: (params) => request("/measurements", { params }),
  create: (body) => request("/measurements", { method: "POST", body }),
  update: (id, body) => request(`/measurements/${id}`, { method: "PUT", body }),
  remove: (id) => request(`/measurements/${id}`, { method: "DELETE" }),
};
