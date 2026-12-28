import api from "./api";

export const getStudents = async () => {
  const response = await api.get("/students");
  return response.data;
};

export const createStudent = async (data) => {
  const response = await api.post("/students", data);
  return response.data;
};

export const updateStudent = async (id, data) => {
  const response = await api.put(`/students/${id}`, data);
  return response.data;
};

export const updateStudentStatus = async (id, isActive) => {
  const response = await api.patch(
    `/students/${id}/status`,
    { isActive }
  );

  return response.data;
};

export const resetStudentPassword = async (id, password) => {
  const response = await api.patch(
    `/students/${id}/password`,
    { password }
  );

  return response.data;
};