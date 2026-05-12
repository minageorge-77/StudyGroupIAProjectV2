export function setSession({ accessToken, user }) {
  if (accessToken) localStorage.setItem("accessToken", accessToken);
  if (user) {
    localStorage.setItem("loggedInUser", JSON.stringify(user));
    localStorage.setItem("isLoggedIn", "true");
  }
}

export function clearSession() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("loggedInUser");
  localStorage.removeItem("isLoggedIn");
  localStorage.removeItem("rememberedEmail");
}

export function mapUserFromApi(u) {
  if (!u) return null;
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    status: u.creatorStatus ?? undefined,
  };
}
