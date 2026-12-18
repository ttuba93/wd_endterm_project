import { request } from "./http.js";

export const workoutService = {
  list: (params) => request("/workouts", { params }),
  get: (id) => request(`/workouts/${id}`),
  create: (body) => request("/workouts", { method: "POST", body }),
  update: (id, body) => request(`/workouts/${id}`, { method: "PUT", body }),
  remove: (id) => request(`/workouts/${id}`, { method: "DELETE" }),
  addExercise: (id, body) => request(`/workouts/${id}/exercises`, { method: "POST", body }),
  updateExercise: (id, exerciseId, body) =>
    request(`/workouts/${id}/exercises/${exerciseId}`, { method: "PUT", body }),
  removeExercise: (id, exerciseId) => request(`/workouts/${id}/exercises/${exerciseId}`, { method: "DELETE" }),
};
