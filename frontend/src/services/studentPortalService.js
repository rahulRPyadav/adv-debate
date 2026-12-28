import api from "./api";

const get = async (path) => {
  const response = await api.get(`/student${path}`);
  return response.data;
};

export const getDashboard = () => get("/dashboard");

export const getMyDebates = () => get("/debates");

export const getMyDebate = (id) =>
  get(`/debates/${id}`);

export const getMyAttendance = () =>
  get("/attendance");

export const getMyPerformance = () =>
  get("/performance");

export const getMyResults = () =>
  get("/results");

export const getMyFeedback = () =>
  get("/feedback");

export const getLeaderboard = () =>
  get("/leaderboard");

export const getMyProfile = () =>
  get("/profile");

export const changePassword = async (data) => {
  const response = await api.patch(
    "/student/change-password",
    data
  );

  return response.data;
};