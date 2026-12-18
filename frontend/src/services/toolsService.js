import { request } from "./http.js";

export const toolsService = {
  calculate: (body) => request("/tools/calculate", { method: "POST", body, auth: false }),
};
