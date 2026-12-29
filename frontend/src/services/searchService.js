import api from "./api";

export const globalSearch = async (query, signal) => {
  const response = await api.get("/search", {
    params: {
      q: query,
    },
    signal,
  });

  return response.data;
};