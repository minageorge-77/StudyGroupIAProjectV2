import api from "./axios.js";

export async function getGroups(filters = {}) {
  const response = await api.get("/groups", {
    params: filters,
  });

  return response.data;
}

export async function getGroupById(id) {
  const response = await api.get(`/groups/${id}`);
  return response.data;
}

export async function getMyGroups() {
  const response = await api.get("/groups/my");
  return response.data;
}

export async function createGroup(group) {
  const response = await api.post("/groups", group);
  return response.data;
}

export async function updateGroup(id, group) {
  const response = await api.put(`/groups/${id}`, group);
  return response.data;
}

export async function deleteGroup(id) {
  const response = await api.delete(`/groups/${id}`);
  return response.data;
}