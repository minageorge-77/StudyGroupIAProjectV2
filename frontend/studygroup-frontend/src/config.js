/** Base URL for API (no trailing slash). Empty string uses Vite dev proxy to the backend. */
export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") ?? "";
