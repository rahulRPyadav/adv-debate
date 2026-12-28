import api from "./api";

// Generate result preview
export const previewResult = async (debateId) => {
  const response = await api.get(
    `/results/debate/${debateId}/preview`
  );

  return response.data;
};

// Publish result
export const publishResult = async (debateId) => {
  const response = await api.post(
    `/results/debate/${debateId}/publish`
  );

  return response.data;
};

// Get published results
export const getResults = async () => {
  const response = await api.get("/results");

  return response.data;
};

// Get single published result
export const getResult = async (debateId) => {
  const response = await api.get(
    `/results/debate/${debateId}`
  );

  return response.data;
};

// Get overall leaderboard
export const getLeaderboard = async () => {
  const response = await api.get(
    "/results/leaderboard"
  );

  return response.data;
};