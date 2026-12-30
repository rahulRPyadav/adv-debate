import * as webPush from "web-push";

import User from "../models/User.js";
import PushSubscription from "../models/PushSubscription.js";

import {
  getVapidConfig,
  normalizePushSubscription,
} from "./pushUtils.js";

const BATCH_SIZE = 8;

// ==========================================
// NOTIFICATION CONTENT
// ==========================================

const messages = {
  debate: "You have a new debate update.",
  team: "Your team assignment has been updated.",
  attendance: "Your attendance has been updated.",
  evaluation: "A new evaluation update is available.",
  result: "A new debate result is available.",
  announcement: "You have a new announcement.",
  system: "You have a new notification.",
};

const studentPaths = {
  debate: "debates",
  team: "teams",
  attendance: "attendance",
  evaluation: "performance",
  result: "results",
};

const adminPaths = {
  debate: "debates",
  team: "teams",
  attendance: "attendance",
  evaluation: "evaluation",
  result: "results",
};

// ==========================================
// BUILD SAFE NOTIFICATION PAYLOAD
// ==========================================

const buildPayload = (notification, role) => {
  const type = notification.type;

  const paths =
    role === "admin"
      ? adminPaths
      : studentPaths;

  const page =
    paths[type] || "notifications";

  const base =
    role === "admin" ? "/admin" : "/student";

  return JSON.stringify({
    title: "RP DebateHub",

    body: messages[type] || messages.system,

    icon: "/pwa-192.png",

    badge: "/pwa-192.png",

    tag: `rp-debatehub-${notification._id}`,

    url: `${base}/${page}`,
  });
};

// ==========================================
// REMOVE STALE SUBSCRIPTION
// ==========================================

const removeSubscription = async (subscription) => {
  await PushSubscription.deleteOne({
    _id: subscription._id,
    updatedAt: subscription.updatedAt,
  });
};

// ==========================================
// SEND PUSH NOTIFICATIONS
// ==========================================

export const sendPushNotifications = async (
  notifications = []
) => {
  const summary = {
    sent: 0,
    failed: 0,
    removed: 0,
  };

  const vapidDetails = getVapidConfig();

  if (!vapidDetails || !notifications.length) {
    return summary;
  }

  // One notification per recipient in this batch
  const notificationMap = new Map();

  for (const notification of notifications) {
    if (notification.recipient) {
      notificationMap.set(
        String(notification.recipient),
        notification
      );
    }
  }

  const recipientIds = [
    ...notificationMap.keys(),
  ];

  if (!recipientIds.length) {
    return summary;
  }

  // Only active accounts can receive notifications
  const users = await User.find({
    _id: { $in: recipientIds },
    isActive: true,
    role: { $in: ["admin", "student"] },
  })
    .select("+sessionVersion")
    .lean();

  const userMap = new Map(
    users.map((user) => [
      String(user._id),
      user,
    ])
  );

  if (!userMap.size) {
    return summary;
  }

  // Load valid device subscriptions
  const subscriptions = PushSubscription.find({
    user: {
      $in: [...userMap.keys()],
    },

    $or: [
      { expirationTime: null },
      {
        expirationTime: {
          $gt: new Date(),
        },
      },
    ],
  })
    .select(
      "+endpoint +keys.p256dh +keys.auth"
    )
    .lean()
    .cursor();

  // Send to a single device
  const sendToDevice = async (subscription) => {
    try {
      const user = userMap.get(
        String(subscription.user)
      );

      const notification = notificationMap.get(
        String(subscription.user)
      );

      if (!user || !notification) {
        return;
      }

      // Remove subscriptions from revoked sessions
      if (
        subscription.sessionVersion !==
        (user.sessionVersion ?? 0)
      ) {
        await removeSubscription(subscription);

        summary.removed++;

        return;
      }

      // Revalidate destination before sending
      const validated = normalizePushSubscription({
        endpoint: subscription.endpoint,
        keys: subscription.keys,

        expirationTime: subscription.expirationTime
          ? new Date(
              subscription.expirationTime
            ).getTime()
          : null,
      });

      if (
        !validated ||
        validated.endpointHash !== subscription.endpointHash
      ) {
        await removeSubscription(subscription);

        summary.removed++;

        return;
      }

      try {
        await webPush.sendNotification(
          {
            endpoint: validated.endpoint,
            keys: validated.keys,
          },

          buildPayload(notification, user.role),

          {
            vapidDetails,
            TTL: 300,
            urgency: "normal",
            timeout: 10000,
          }
        );

        summary.sent++;

      } catch (error) {

        // Browser subscription no longer exists
        if (
          error.statusCode === 404 ||
          error.statusCode === 410
        ) {
          await removeSubscription(subscription);

          summary.removed++;

          return;
        }

        summary.failed++;
      }

    } catch {
      summary.failed++;
    }
  };

  // Limit simultaneous push requests
  let batch = [];

  for await (const subscription of subscriptions) {
    batch.push(subscription);

    if (batch.length >= BATCH_SIZE) {
      await Promise.all(
        batch.map(sendToDevice)
      );

      batch = [];
    }
  }

  if (batch.length) {
    await Promise.all(
      batch.map(sendToDevice)
    );
  }

  if (summary.failed > 0) {
    console.warn(
      "Push notification delivery:",
      summary
    );
  }

  return summary;
};