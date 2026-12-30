import PushSubscription from "../models/PushSubscription.js";

import {
  normalizePushEndpoint,
  normalizePushSubscription,
  hashPushEndpoint,
  getVapidConfig,
} from "../utils/pushUtils.js";

const MAX_ACTIVE_DEVICES = 10;

const getSessionVersion = (req) =>
  req.authSessionVersion ??
  req.user.sessionVersion ??
  0;

const getActiveFilter = (req) => ({
  user: req.user._id,
  sessionVersion: getSessionVersion(req),

  $or: [
    { expirationTime: null },
    { expirationTime: { $gt: new Date() } },
  ],
});

// ==========================================
// GET VAPID PUBLIC KEY
// ==========================================

export const getPublicKey = async (req, res) => {
  const config = getVapidConfig();

  if (!config) {
    return res.status(503).json({
      success: false,
      message: "Push notifications are not configured",
    });
  }

  return res.status(200).json({
    success: true,
    publicKey: config.publicKey,
  });
};

// ==========================================
// CHECK SUBSCRIPTION STATUS
// ==========================================

export const getPushStatus = async (req, res) => {
  try {
    const endpoint = normalizePushEndpoint(
      req.body?.endpoint
    );

    if (!endpoint) {
      return res.status(400).json({
        success: false,
        message: "Invalid push endpoint",
      });
    }

    const subscription = await PushSubscription.exists({
      ...getActiveFilter(req),
      endpointHash: hashPushEndpoint(endpoint),
    });

    return res.status(200).json({
      success: true,
      subscribed: Boolean(subscription),
    });

  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to check notification status",
    });
  }
};

// ==========================================
// REGISTER PUSH SUBSCRIPTION
// ==========================================

export const subscribePush = async (req, res) => {
  try {
    if (!getVapidConfig()) {
      return res.status(503).json({
        success: false,
        message: "Push notifications are not configured",
      });
    }

    const subscription = normalizePushSubscription(
      req.body?.subscription
    );

    if (!subscription) {
      return res.status(400).json({
        success: false,
        message: "Invalid or unsupported push subscription",
      });
    }

    const sessionVersion = getSessionVersion(req);

    const existing = await PushSubscription.findOne({
      endpointHash: subscription.endpointHash,
    })
      .select("user sessionVersion expirationTime")
      .lean();

    // Do not silently transfer another account's device
    if (
      existing &&
      String(existing.user) !== String(req.user._id)
    ) {
      return res.status(409).json({
        success: false,
        message:
          "This subscription belongs to another account. Re-enable notifications on this device.",
      });
    }

    const alreadyActive =
      existing &&
      existing.sessionVersion === sessionVersion &&
      (
        existing.expirationTime == null ||
        new Date(existing.expirationTime) > new Date()
      );

    if (!alreadyActive) {
      const activeDevices =
        await PushSubscription.countDocuments(
          getActiveFilter(req)
        );

      if (activeDevices >= MAX_ACTIVE_DEVICES) {
        return res.status(400).json({
          success: false,
          message: "Maximum notification devices reached",
        });
      }
    }

    await PushSubscription.updateOne(
      {
        endpointHash: subscription.endpointHash,
        user: req.user._id,
      },
      {
        $set: {
          endpoint: subscription.endpoint,
          keys: subscription.keys,
          expirationTime: subscription.expirationTime,
          sessionVersion,
        },

        $setOnInsert: {
          user: req.user._id,
          endpointHash: subscription.endpointHash,
        },
      },
      {
        upsert: true,
        runValidators: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Push notifications enabled",
      subscribed: true,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Subscription conflict. Please try again",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to enable push notifications",
    });
  }
};

// ==========================================
// REMOVE PUSH SUBSCRIPTION
// ==========================================

export const unsubscribePush = async (req, res) => {
  try {
    const endpoint = normalizePushEndpoint(
      req.body?.endpoint
    );

    if (!endpoint) {
      return res.status(400).json({
        success: false,
        message: "Invalid push endpoint",
      });
    }

    await PushSubscription.deleteOne({
      user: req.user._id,
      endpointHash: hashPushEndpoint(endpoint),
    });

    return res.status(200).json({
      success: true,
      message: "Push notifications disabled",
      subscribed: false,
    });

  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to disable push notifications",
    });
  }
};