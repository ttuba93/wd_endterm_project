import { request } from "./http.js";

export const mealService = {
  list: (params) => request("/meals", { params }),
  create: (body) => request("/meals", { method: "POST", body }),
  update: (id, body) => request(`/meals/${id}`, { method: "PUT", body }),
  remove: (id) => request(`/meals/${id}`, { method: "DELETE" }),
};
