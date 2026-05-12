import { API_BASE_URL } from "../config.js";

function authHeaders() {
  const token = localStorage.getItem("accessToken");
  const h = { "Content-Type": "application/json" };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function parseJsonOrText(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function apiFetch(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const headers = { ...authHeaders(), ...options.headers };
  const res = await fetch(url, { ...options, headers });
  const body = await parseJsonOrText(res);
  if (!res.ok) {
    const msg =
      (body && body.message) ||
      (typeof body === "string" ? body : null) ||
      res.statusText;
    const err = new Error(msg || `HTTP ${res.status}`);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

export const authApi = {
  login: (payload) =>
    apiFetch("/api/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  register: (payload) =>
    apiFetch("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  me: () => apiFetch("/api/auth/me", { method: "GET" }),
};

export const groupsApi = {
  search: (params = {}) => {
    const q = new URLSearchParams();
    if (params.search) q.set("search", params.search);
    if (params.subject) q.set("subject", params.subject);
    if (params.type) q.set("type", params.type);
    if (params.location) q.set("location", params.location);
    const qs = q.toString();
    return apiFetch(`/api/groups${qs ? `?${qs}` : ""}`, { method: "GET" });
  },
  get: (id) => apiFetch(`/api/groups/${id}`, { method: "GET" }),
  membership: (id) => apiFetch(`/api/groups/${id}/membership`, { method: "GET" }),
  create: (payload) =>
    apiFetch("/api/groups", { method: "POST", body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiFetch(`/api/groups/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  delete: (id) => apiFetch(`/api/groups/${id}`, { method: "DELETE" }),
  mineCreator: () => apiFetch("/api/groups/mine/creator", { method: "GET" }),
  mineJoined: () => apiFetch("/api/groups/mine/joined", { method: "GET" }),
  addMaterial: (id, payload) =>
    apiFetch(`/api/groups/${id}/materials`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const joinRequestsApi = {
  create: (groupId) =>
    apiFetch(`/api/join-requests/groups/${groupId}`, { method: "POST" }),
  cancel: (groupId) =>
    apiFetch(`/api/join-requests/groups/${groupId}/me`, { method: "DELETE" }),
  leave: (groupId) =>
    apiFetch(`/api/join-requests/groups/${groupId}/leave`, { method: "POST" }),
  forCreator: () => apiFetch("/api/join-requests/creator", { method: "GET" }),
  forStudent: () => apiFetch("/api/join-requests/student", { method: "GET" }),
  approve: (requestId) =>
    apiFetch(`/api/join-requests/${requestId}/approve`, { method: "POST" }),
  reject: (requestId) =>
    apiFetch(`/api/join-requests/${requestId}/reject`, { method: "POST" }),
};

export const adminApi = {
  stats: () => apiFetch("/api/admin/stats", { method: "GET" }),
  creators: () => apiFetch("/api/admin/creators", { method: "GET" }),
  approveCreator: (email) =>
    apiFetch(`/api/admin/creators/${encodeURIComponent(email)}/approve`, {
      method: "POST",
    }),
  rejectCreator: (email) =>
    apiFetch(`/api/admin/creators/${encodeURIComponent(email)}/reject`, {
      method: "POST",
    }),
  groups: () => apiFetch("/api/admin/groups", { method: "GET" }),
  approveGroup: (id) =>
    apiFetch(`/api/admin/groups/${id}/approve`, { method: "POST" }),
  rejectGroup: (id) =>
    apiFetch(`/api/admin/groups/${id}/reject`, { method: "POST" }),
};

export const notificationsApi = {
  list: () => apiFetch("/api/notifications", { method: "GET" }),
};

export const discussionApi = {
  list: (groupId) =>
    apiFetch(`/api/groups/${groupId}/discussion`, { method: "GET" }),
  post: (groupId, text) =>
    apiFetch(`/api/groups/${groupId}/discussion`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
};

export const chatApi = {
  groupAssistant: (payload) =>
    apiFetch("/api/chat/group-assistant", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export function hubUrl(path) {
  const base = API_BASE_URL || "";
  return `${base}${path}`;
}
