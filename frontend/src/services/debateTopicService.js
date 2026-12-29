import api from "./api";

// Get topics
export const getTopics = async (params = {}, signal) => {
  const response = await api.get("/debate-topics", {
    params,
    signal,
  });

  return response.data;
};

// Create topic
export const createTopic = async (data) => {
  const response = await api.post(
    "/debate-topics",
    data
  );

  return response.data;
};

// Update topic
export const updateTopic = async (id, data) => {
  const response = await api.put(
    `/debate-topics/${id}`,
    data
  );

  return response.data;
};

// Archive or restore topic
export const archiveTopic = async (id, isArchived) => {
  const response = await api.patch(
    `/debate-topics/${id}/archive`,
    { isArchived }
  );

  return response.data;
};