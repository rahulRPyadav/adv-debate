import api from "./api";

// Get debate-wise evaluations
export const getDebateEvaluations = async (debateId) => {
  const response = await api.get(
    `/evaluations/debate/${debateId}`
  );

  return response.data;
};

// Save or update evaluation
export const saveEvaluation = async (
  debateId,
  studentId,
  data
) => {
  const response = await api.put(
    `/evaluations/debate/${debateId}/student/${studentId}`,
    data
  );

  return response.data;
};

// Get evaluation history
export const getEvaluationHistory = async () => {
  const response = await api.get("/evaluations");

  return response.data;
};

// Get individual student performance
export const getStudentEvaluations = async (studentId) => {
  const response = await api.get(
    `/evaluations/student/${studentId}`
  );

  return response.data;
};