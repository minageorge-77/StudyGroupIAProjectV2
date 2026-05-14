import { API_BASE_URL } from "../config.js";
import { getNotificationsForCurrentUser } from "../utils/notifications.js";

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

function errorMessage(status, body) {
  if (typeof body === "string" && body.trim()) return body;
  if (body && typeof body === "object") {
    return (
      body.message ||
      body.detail ||
      body.title ||
      (Array.isArray(body.errors) ? body.errors.join(", ") : null) ||
      null
    );
  }
  return `HTTP ${status}`;
}

export async function apiFetch(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const headers = { ...authHeaders(), ...options.headers };
  const res = await fetch(url, { ...options, headers });
  const body = await parseJsonOrText(res);
  if (!res.ok) {
    const msg = errorMessage(res.status, body) || res.statusText;
    const err = new Error(msg || `HTTP ${res.status}`);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

/** Map backend ApprovalStatus / role strings to lowercase UI roles */
export function normalizeRole(role) {
  if (!role) return "student";
  const r = String(role);
  if (r === "GroupCreator") return "creator";
  if (r === "Student") return "student";
  if (r === "Admin") return "admin";
  return r.toLowerCase();
}

export function normalizeApprovalStatus(status) {
  if (!status) return "pending";
  return String(status).toLowerCase();
}

export function formatMeetingSchedule(value) {
  if (value == null || value === "") return "Not specified";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString();
}

const STUDENT_JOIN_KEY = "studyGroup_studentJoinRequests";

function readStudentJoinRequests() {
  try {
    const raw = localStorage.getItem(STUDENT_JOIN_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeStudentJoinRequests(rows) {
  localStorage.setItem(STUDENT_JOIN_KEY, JSON.stringify(rows));
}

export function recordStudentJoinRequest(groupId, groupTitle) {
  const uid =
    JSON.parse(localStorage.getItem("loggedInUser") || "null")?.email || "";
  if (!uid) return;
  const rows = readStudentJoinRequests().filter(
    (r) => !(r.userKey === uid && r.groupId === groupId)
  );
  rows.push({
    userKey: uid,
    groupId,
    groupTitle: groupTitle || `Group #${groupId}`,
    status: "Pending",
    id: `local-${groupId}-${Date.now()}`,
    updatedAt: new Date().toISOString(),
  });
  writeStudentJoinRequests(rows);
}

export function clearStudentJoinRequestForGroup(groupId) {
  const uid =
    JSON.parse(localStorage.getItem("loggedInUser") || "null")?.email || "";
  if (!uid) return;
  const rows = readStudentJoinRequests().filter(
    (r) => !(r.userKey === uid && r.groupId === groupId)
  );
  writeStudentJoinRequests(rows);
}

/** True if GET discussions succeeds (member). */
export async function isGroupMember(groupId) {
  const token = localStorage.getItem("accessToken");
  if (!token) return false;
  try {
    await apiFetch(`/api/groups/${groupId}/discussions`, { method: "GET" });
    return true;
  } catch (e) {
    if (e.status === 401 || e.status === 403) return false;
    throw e;
  }
}

export const authApi = {
  login: (payload) =>
    apiFetch("/api/Auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: payload.email,
        password: payload.password,
      }),
    }),
  register: (payload) => {
    let roleNum = payload.role;
    if (typeof roleNum === "string") {
      if (roleNum === "creator") roleNum = 2;
      else if (roleNum === "student") roleNum = 3;
      else roleNum = Number(roleNum);
    }
    return apiFetch("/api/Auth/register", {
      method: "POST",
      body: JSON.stringify({
        fullName: payload.fullName,
        email: payload.email,
        password: payload.password,
        role: roleNum,
      }),
    });
  },
};

export const groupsApi = {
  /** Public approved groups; optional subject, location, meetingTime (ISO date). */
  search: (params = {}) => {
    const q = new URLSearchParams();
    if (params.subject) q.set("subject", params.subject);
    if (params.location) q.set("location", params.location);
    if (params.meetingTime) q.set("meetingTime", params.meetingTime);
    const qs = q.toString();
    return apiFetch(`/api/Groups${qs ? `?${qs}` : ""}`, { method: "GET" });
  },

  /** Find approved group in public list, or (admin) load header via members roster for any group id. */
  get: async (id) => {
    const list = await groupsApi.search({});
    const g = Array.isArray(list) ? list.find((x) => x.id === id) : null;
    if (g) return g;

    const user = JSON.parse(localStorage.getItem("loggedInUser") || "null");
    const token = localStorage.getItem("accessToken");
    if (user?.role === "admin" && token) {
      const r = await groupsApi.membersRoster(id);
      return {
        id: r.id,
        subject: r.subject,
        description: r.description,
        maximumMembers: r.maximumMembers,
        meetingType: r.meetingType,
        location: r.location,
        meetingSchedule: r.meetingSchedule,
        status: r.status,
        creatorName: r.creatorName,
        creatorEmail: r.creatorEmail,
      };
    }

    const err = new Error("Group not found or not approved.");
    err.status = 404;
    throw err;
  },

  mineCreator: () => apiFetch("/api/Groups/my", { method: "GET" }),

  /** Groups the current student can access (approved member via discussions endpoint). */
  mineJoined: async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) return [];
    const list = await groupsApi.search({});
    if (!Array.isArray(list) || list.length === 0) return [];
    const joined = [];
    for (const g of list) {
      try {
        if (await isGroupMember(g.id)) joined.push(g);
      } catch {
        /* skip */
      }
    }
    return joined;
  },

  create: (payload) =>
    apiFetch("/api/Groups", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    apiFetch(`/api/Groups/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  delete: (id) => apiFetch(`/api/Groups/${id}`, { method: "DELETE" }),

  /** Creator + approved students (+ group header). Admin or group members only. */
  membersRoster: (id) =>
    apiFetch(`/api/Groups/${id}/members`, { method: "GET" }),

  listMaterials: (groupId) =>
    apiFetch(`/api/groups/${groupId}/materials`, { method: "GET" }),

  addMaterial: async (groupId, formData) => {
    const url = `${API_BASE_URL}/api/groups/${groupId}/materials`;
    const token = localStorage.getItem("accessToken");
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    
    const res = await fetch(url, {
      method: "POST",
      body: formData,
      headers
    });
    const text = await res.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
    if (!res.ok) {
       const msg = body?.message || (typeof body === 'string' && body) || `HTTP ${res.status}`;
       throw new Error(msg);
    }
    return body;
  },

  /** Membership: API has no dedicated route; infer from discussions + local pending joins. */
  membership: async (groupId) => {
    const member = await isGroupMember(groupId);
    const uid =
      JSON.parse(localStorage.getItem("loggedInUser") || "null")?.email || "";
    const pending = readStudentJoinRequests().some(
      (r) => r.userKey === uid && r.groupId === groupId && r.status === "Pending"
    );
    return {
      isMember: member,
      hasPendingRequest: pending && !member,
    };
  },
};

export const joinRequestsApi = {
  create: async (groupId) => {
    const out = await apiFetch(`/api/JoinRequests/${groupId}`, {
      method: "POST",
    });
    return out;
  },

  /** Per-group join requests (creator only). */
  forGroup: (groupId) =>
    apiFetch(`/api/JoinRequests/group/${groupId}`, { method: "GET" }),

  forCreator: async () => {
    const mine = await groupsApi.mineCreator();
    const groups = Array.isArray(mine) ? mine : [];
    const merged = [];
    for (const g of groups) {
      let reqs = [];
      try {
        reqs = await joinRequestsApi.forGroup(g.id);
      } catch {
        reqs = [];
      }
      if (!Array.isArray(reqs)) continue;
      const title = g.subject || `Group #${g.id}`;
      for (const r of reqs) {
        merged.push({
          id: r.id,
          userName: r.studentName,
          userEmail: r.studentEmail,
          status: r.status,
          groupId: g.id,
          groupTitle: title,
        });
      }
    }
    return merged;
  },

  forStudent: async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) return [];
    const uid =
      JSON.parse(localStorage.getItem("loggedInUser") || "null")?.email || "";
    if (!uid) return [];
    const rows = readStudentJoinRequests().filter((r) => r.userKey === uid);
    const out = [];
    for (const r of rows) {
      let stillPending = r.status === "Pending";
      if (stillPending) {
        try {
          if (await isGroupMember(r.groupId)) stillPending = false;
        } catch {
          stillPending = true;
        }
      }
      out.push({
        id: r.id,
        groupId: r.groupId,
        groupTitle: r.groupTitle,
        status: stillPending ? "Pending" : "Approved",
      });
    }
    return out;
  },

  approve: (requestId) =>
    apiFetch(`/api/JoinRequests/${requestId}/approve`, { method: "POST" }),
  reject: (requestId) =>
    apiFetch(`/api/JoinRequests/${requestId}/reject`, { method: "POST" }),
};

export const adminApi = {
  pendingCreators: () =>
    apiFetch("/api/Admin/pending-creators", { method: "GET" }),
  pendingGroups: () =>
    apiFetch("/api/Admin/pending-groups", { method: "GET" }),
  stats: () =>
    apiFetch("/api/Admin/dashboard-stats", { method: "GET" }),
  allCreators: () =>
    apiFetch("/api/Admin/creators", { method: "GET" }),
  allGroups: () =>
    apiFetch("/api/Admin/groups", { method: "GET" }),
  approveCreator: (id) =>
    apiFetch(`/api/Admin/creators/${id}/approve`, { method: "POST" }),
  rejectCreator: (id) =>
    apiFetch(`/api/Admin/creators/${id}/reject`, { method: "POST" }),
  approveGroup: (id) =>
    apiFetch(`/api/Admin/groups/${id}/approve`, { method: "POST" }),
  rejectGroup: (id) =>
    apiFetch(`/api/Admin/groups/${id}/reject`, { method: "POST" }),
};

export const notificationsApi = {
  list: () => Promise.resolve(getNotificationsForCurrentUser()),
};

export const discussionApi = {
  list: (groupId) =>
    apiFetch(`/api/groups/${groupId}/discussions`, { method: "GET" }),
  post: (groupId, text) =>
    apiFetch(`/api/groups/${groupId}/discussions`, {
      method: "POST",
      body: JSON.stringify({ content: text }),
    }),
};

export function hubUrl(path) {
  const base = API_BASE_URL || "";
  return `${base}${path}`;
}
