import { request } from "./http.js";

export const waterService = {
  list: (params) => request("/water", { params }),
  add: (body) => request("/water", { method: "POST", body }),
  remove: (id) => request(`/water/${id}`, { method: "DELETE" }),
};
