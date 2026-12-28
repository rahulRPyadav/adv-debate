import Notification from "../models/Notification.js";
import mongoose from "mongoose";

// ==========================================
// CREATE MULTIPLE NOTIFICATIONS
// ==========================================

export const createNotifications = async ({
  recipients = [],
  sender = null,
  type = "system",
  title,
  message,
  debate = null,
}) => {
  const uniqueRecipients = [
    ...new Set(
      recipients
        .filter(Boolean)
        .map((id) => String(id))
    ),
  ];

  if (
    uniqueRecipients.some(
      (id) => !mongoose.isObjectIdOrHexString(id)
    )
  ) {
    throw new Error("Invalid notification recipient");
  }

  if (!uniqueRecipients.length) {
    return [];
  }

  const notifications = uniqueRecipients.map(
    (recipient) => ({
      recipient,
      sender,
      type,
      title,
      message,
      debate,
      isRead: false,
      readAt: null,
    })
  );

  return Notification.insertMany(notifications);
};

// ==========================================
// CREATE SINGLE NOTIFICATION
// ==========================================

export const createNotification = async ({
  recipient,
  sender = null,
  type = "system",
  title,
  message,
  debate = null,
}) => {
  const notifications = await createNotifications({
    recipients: [recipient],
    sender,
    type,
    title,
    message,
    debate,
  });

  return notifications[0] || null;
};