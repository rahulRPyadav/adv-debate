import api from "./api";

// ==========================================
// STUDENT: GET MY ACHIEVEMENTS
// ==========================================

export const getMyAchievements = async () => {
  const response = await api.get("/achievements/me");

  return response.data;
};

// ==========================================
// ADMIN: GET STUDENT ACHIEVEMENTS
// ==========================================

export const getStudentAchievements = async (
  studentId,
  signal
) => {
  const response = await api.get(
    `/achievements/student/${studentId}`,
    { signal }
  );

  return response.data;
};