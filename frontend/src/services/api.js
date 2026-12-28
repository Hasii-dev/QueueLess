import axios from "axios";
import { API_URL } from "../config/env";

// Session JWT lives in an HttpOnly cookie set by the API, so it
// is never readable or stored by frontend JavaScript. The CSRF
// token is kept in memory only and echoed in a header on
// state-changing requests (double-submit pattern).
let csrfToken = null;

export const setCsrfToken = (token) => {
  csrfToken = token || null;
};

export const clearCsrfToken = () => {
  csrfToken = null;
};

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const method = (config.method || "get").toLowerCase();
    if (csrfToken && !["get", "head", "options"].includes(method)) {
      config.headers["X-CSRF-Token"] = csrfToken;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
