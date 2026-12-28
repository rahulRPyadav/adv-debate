import api from "./api";

export const getDebates = async () => {
  const response = await api.get("/debates");
  return response.data;
};

export const getDebate = async (id) => {
  const response = await api.get(`/debates/${id}`);
  return response.data;
};

export const createDebate = async (data) => {
  const response = await api.post("/debates", data);
  return response.data;
};

export const updateDebate = async (id, data) => {
  const response = await api.put(`/debates/${id}`, data);
  return response.data;
};

export const updateDebateStatus = async (id, status) => {
  const response = await api.patch(
    `/debates/${id}/status`,
    { status }
  );

  return response.data;
};