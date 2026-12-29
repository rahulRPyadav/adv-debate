import api from "./api";

// Get saved teams
export const getTeams = async (debateId) => {
  const response = await api.get(`/teams/${debateId}`);

  return response.data;
};

// Generate random or smart teams
export const generateTeams = async (
  debateId,
  mode = "random"
) => {
  const response = await api.post(
    `/teams/${debateId}/generate`,
    { mode }
  );

  return response.data;
};

// Save final teams
export const saveTeams = async (debateId, data) => {
  const response = await api.put(
    `/teams/${debateId}`,
    data
  );

  return response.data;
};

// Reset saved teams
export const resetTeams = async (debateId) => {
  const response = await api.delete(
    `/teams/${debateId}`
  );

  return response.data;
};