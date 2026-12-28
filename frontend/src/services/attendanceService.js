import api from "./api";

// Get attendance for a debate
export const getDebateAttendance = async (debateId) => {
  const response = await api.get(
    `/attendance/debate/${debateId}`
  );

  return response.data;
};

// Save or update attendance
export const saveAttendance = async (debateId, records) => {
  const response = await api.put(
    `/attendance/debate/${debateId}`,
    { records }
  );

  return response.data;
};

// Get all attendance history
export const getAttendanceHistory = async () => {
  const response = await api.get("/attendance");

  return response.data;
};

// Get individual student attendance
export const getStudentAttendance = async (studentId) => {
  const response = await api.get(
    `/attendance/student/${studentId}`
  );

  return response.data;
};