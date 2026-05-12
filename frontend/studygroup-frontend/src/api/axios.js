import axios from "axios";
import { API_BASE_URL } from "../config.js";

const base = API_BASE_URL ? `${API_BASE_URL.replace(/\/$/, "")}/api` : "/api";

const api = axios.create({
  baseURL: base,
});

api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem("accessToken") || localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
