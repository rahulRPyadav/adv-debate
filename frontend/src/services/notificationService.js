import api from "./api";

const base = "/notifications";

export const getNotifications = async ({
  filter = "all",
  page = 1,
  limit = 20,
  signal,
} = {}) => {
  const response = await api.get(base, {
    params: { filter, page, limit },
    signal,
  });
  return response.data;
};

export const getUnreadCount = async (signal) => {
  const response = await api.get(`${base}/unread-count`, { signal });
  return response.data;
};

export const markNotificationAsRead = async (id) => {
  const response = await api.patch(`${base}/${id}/read`);
  return response.data;
};

export const markAllNotificationsAsRead = async () => {
  const response = await api.patch(`${base}/read-all`);
  return response.data;
};

export const deleteNotification = async (id) => {
  const response = await api.delete(`${base}/${id}`);
  return response.data;
};

export const clearReadNotifications = async () => {
  const response = await api.delete(`${base}/clear-read`);
  return response.data;
};

export const sendAnnouncement = async (data) => {
  const response = await api.post(`${base}/announcement`, data);
  return response.data;
};
