import api from "./api";

// Overall analytics
export const getAnalytics = async (period = "6") => {
  const response = await api.get("/analytics", {
    params: { period },
  });

  return response.data;
};

// Individual student analytics
export const getStudentAnalytics = async (
  studentId,
  period = "6"
) => {
  const response = await api.get(
    `/analytics/student/${studentId}`,
    {
      params: { period },
    }
  );

  return response.data;
};