import { request } from "./http.js";

export const statsService = {
  daily: (date) => request("/stats/daily", { params: { date } }),
  weekly: (end, days = 7) => request("/stats/weekly", { params: { end, days } }),
};
