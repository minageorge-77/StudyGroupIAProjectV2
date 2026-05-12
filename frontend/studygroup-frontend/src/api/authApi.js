import api from "./axios.js";
import { mapUserFromApi } from "../services/session.js";

export async function login(email, password) {
  try {
    const response = await api.post("/Auth/login", {
      email,
      password,
    });

    const d = response.data;
    const accessToken = d.token ?? d.Token;
    const user = mapUserFromApi({
      userId: d.userId ?? d.UserId,
      fullName: d.fullName ?? d.FullName,
      email: d.email ?? d.Email,
      role: d.role ?? d.Role,
    });

    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("token", accessToken);
    localStorage.setItem("user", JSON.stringify({ ...d, token: accessToken }));

    return { accessToken, user };
  } catch (e) {
    const d = e.response?.data;
    const msg =
      (typeof d === "string" && d) ||
      d?.message ||
      d?.title ||
      e.message ||
      "Login failed";
    throw new Error(msg);
  }
}

export async function register(fullName, email, password, role) {
  let roleNum = role;
  if (typeof role === "string") {
    if (role === "creator") roleNum = 2;
    else if (role === "student") roleNum = 3;
    else roleNum = Number(role);
  }
  const response = await api.post("/Auth/register", {
    fullName,
    email,
    password,
    role: roleNum,
  });

  return response.data;
}

export function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("accessToken");
  localStorage.removeItem("user");
}

export function getCurrentUser() {
  const user = localStorage.getItem("user");

  if (!user) {
    return null;
  }

  return JSON.parse(user);
}
