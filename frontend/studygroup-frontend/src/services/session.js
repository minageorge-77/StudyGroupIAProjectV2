import { normalizeRole } from "./studyGroupApi.js";

export function setSession({ accessToken, user }) {
  if (accessToken) {
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("token", accessToken);
  }
  if (user) {
    localStorage.setItem("loggedInUser", JSON.stringify(user));
    localStorage.setItem("isLoggedIn", "true");
  }
}

export function clearSession() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("token");
  localStorage.removeItem("loggedInUser");
  localStorage.removeItem("isLoggedIn");
  localStorage.removeItem("rememberedEmail");
  localStorage.removeItem("user");
}

/** Map login / JWT-shaped user to UI model */
export function mapUserFromApi(u) {
  if (!u) return null;
  const id = u.id ?? u.userId;
  const roleRaw = u.role ?? u.Role;
  return {
    id,
    fullName: u.fullName ?? u.FullName ?? "",
    email: u.email ?? u.Email ?? "",
    role: normalizeRole(roleRaw),
    status: u.creatorStatus ?? undefined,
  };
}
