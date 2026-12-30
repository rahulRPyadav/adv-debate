
import api from "./api";

const baseURL = String(api.defaults.baseURL || "")
  .replace(/\/+$/, "");

const PUSH_ROUTE = baseURL.endsWith("/api")
  ? "/push"
  : "/api/push";

// Check browser support
export const isPushSupported = () => {
  return (
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
};

// Convert VAPID public key
const urlBase64ToUint8Array = (value) => {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);

  const base64 = (value + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);

  return Uint8Array.from(
    rawData,
    (character) => character.charCodeAt(0)
  );
};

// Get active service worker
const getRegistration = async () => {
  if (!isPushSupported()) {
    throw new Error("Push notifications are not supported.");
  }

  let timer;

  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("Service worker is not ready."));
        }, 10000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
};

// Check current device subscription
export const getPushStatus = async () => {
  const registration = await getRegistration();

  const subscription =
    await registration.pushManager.getSubscription();

  if (!subscription) {
    return {
      subscribed: false,
      hasSubscription: false,
    };
  }

  const { data } = await api.post(`${PUSH_ROUTE}/status`, {
    endpoint: subscription.endpoint,
  });

  return {
    subscribed:
      data.subscribed === true &&
      Notification.permission === "granted",
    hasSubscription: true,
  };
};

// Enable push notifications
export const enablePushNotifications = async () => {
  if (!isPushSupported()) {
    throw new Error("Push notifications are not supported.");
  }

  let permission = Notification.permission;

  if (permission === "default") {
    permission = await Notification.requestPermission();
  }

  if (permission !== "granted") {
    throw new Error(
      "Please allow notifications in your browser settings."
    );
  }

  const { data } = await api.get(`${PUSH_ROUTE}/public-key`);

  if (!data.publicKey) {
    throw new Error("VAPID public key is unavailable.");
  }

  const applicationServerKey = urlBase64ToUint8Array(
    data.publicKey
  );

  const registration = await getRegistration();

  let subscription =
    await registration.pushManager.getSubscription();

  // Replace subscription if VAPID key has changed
  if (subscription) {
    const oldKey = new Uint8Array(
      subscription.options.applicationServerKey || []
    );

    const sameKey =
      oldKey.length === applicationServerKey.length &&
      oldKey.every(
        (value, index) => value === applicationServerKey[index]
      );

    if (!sameKey) {
      await api.post(`${PUSH_ROUTE}/unsubscribe`, {
        endpoint: subscription.endpoint,
      });

      await subscription.unsubscribe();

      subscription = null;
    }
  }

  // Create browser subscription
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    });
  }

  // Save subscription in MongoDB through backend API
  const response = await api.post(`${PUSH_ROUTE}/subscribe`, {
    subscription: subscription.toJSON(),
  });

  return response.data;
};

// Disable notifications on current device
export const disablePushNotifications = async () => {
  const registration = await getRegistration();

  const subscription =
    await registration.pushManager.getSubscription();

  if (!subscription) {
    return { subscribed: false };
  }

  await api.post(`${PUSH_ROUTE}/unsubscribe`, {
    endpoint: subscription.endpoint,
  });

  await subscription.unsubscribe();

  return { subscribed: false };
};
