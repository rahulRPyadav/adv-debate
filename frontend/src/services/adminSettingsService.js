import api from "./api";

const base = "/admin/settings";

export const getAdminSettings = async (signal) => {
  const response = await api.get(base, { signal });
  return response.data;
};

export const updateAdminProfile = async (data) => {
  const response = await api.patch(`${base}/profile`, data);
  return response.data;
};

export const updateAdminPreferences = async (data) => {
  const response = await api.patch(`${base}/preferences`, data);
  return response.data;
};

export const changeAdminPassword = async (data) => {
  const response = await api.patch(`${base}/password`, data);
  return response.data;
};

export const revokeAdminSessions = async (currentPassword) => {
  const response = await api.post(`${base}/sessions/revoke`, { currentPassword });
  return response.data;
};
