// Central place for environment-driven configuration.
// Values come from Vite env variables (see frontend/.env.example).
// The defaults below match the previous hard-coded development URLs,
// so the app behaves exactly as before when no variables are set.

export const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
