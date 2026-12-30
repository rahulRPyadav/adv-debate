import {
  createHash,
  createECDH,
  ECDH,
} from "node:crypto";

// ==========================================
// BASE64URL VALIDATION
// ==========================================

const decodeKey = (value, length) => {
  if (
    typeof value !== "string" ||
    value.length > 256 ||
    !/^[A-Za-z0-9_-]+$/.test(value)
  ) {
    return null;
  }

  try {
    const buffer = Buffer.from(value, "base64url");

    if (
      buffer.length !== length ||
      buffer.toString("base64url") !== value
    ) {
      return null;
    }

    return buffer;
  } catch {
    return null;
  }
};

// ==========================================
// VALIDATE PUSH ENDPOINT
// ==========================================

export const normalizePushEndpoint = (endpoint) => {
  if (
    typeof endpoint !== "string" ||
    endpoint.length > 2048 ||
    /[\s\\]/.test(endpoint)
  ) {
    return null;
  }

  try {
    const url = new URL(endpoint);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.hash ||
      url.port
    ) {
      return null;
    }

    const google =
      url.hostname === "fcm.googleapis.com" &&
      url.pathname.startsWith("/fcm/send/");

    const mozilla =
      url.hostname === "updates.push.services.mozilla.com" &&
      url.pathname.startsWith("/wpush/");

    const apple =
      url.hostname.endsWith(".push.apple.com") &&
      url.pathname.length > 1;

    if (!google && !mozilla && !apple) {
      return null;
    }

    return url.href.length <= 2048
      ? url.href
      : null;

  } catch {
    return null;
  }
};

// ==========================================
// ENDPOINT HASH
// ==========================================

export const hashPushEndpoint = (endpoint) =>
  createHash("sha256")
    .update(endpoint)
    .digest("hex");

// ==========================================
// SUBSCRIPTION VALIDATION
// ==========================================

export const normalizePushSubscription = (subscription) => {
  if (!subscription || typeof subscription !== "object") {
    return null;
  }

  const endpoint = normalizePushEndpoint(
    subscription.endpoint
  );

  if (!endpoint) {
    return null;
  }

  const p256dh = subscription.keys?.p256dh;
  const auth = subscription.keys?.auth;

  const publicKey = decodeKey(p256dh, 65);
  const authKey = decodeKey(auth, 16);

  if (!publicKey || !authKey || publicKey[0] !== 4) {
    return null;
  }

  // Validate the elliptic curve public key
  try {
    ECDH.convertKey(publicKey, "prime256v1");
  } catch {
    return null;
  }

  let expirationTime = null;

  if (subscription.expirationTime != null) {
    const value = subscription.expirationTime;

    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value <= Date.now() ||
      value > 8640000000000000
    ) {
      return null;
    }

    expirationTime = new Date(value);
  }

  return {
    endpoint,
    endpointHash: hashPushEndpoint(endpoint),

    keys: {
      p256dh,
      auth,
    },

    expirationTime,
  };
};

// ==========================================
// VAPID CONFIGURATION
// ==========================================

export const getVapidConfig = () => {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();

  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();

  const subject = process.env.VAPID_SUBJECT?.trim();

  if (
    !publicKey ||
    !privateKey ||
    !subject ||
    !/^mailto:[^@\s]+@[^@\s]+$/i.test(subject)
  ) {
    return null;
  }

  const publicBuffer = decodeKey(publicKey, 65);
  const privateBuffer = decodeKey(privateKey, 32);

  if (!publicBuffer || !privateBuffer) {
    return null;
  }

  // Ensure public and private keys belong to the same pair
  try {
    const ecdh = createECDH("prime256v1");

    ecdh.setPrivateKey(privateBuffer);

    if (!ecdh.getPublicKey().equals(publicBuffer)) {
      return null;
    }
  } catch {
    return null;
  }

  return {
    publicKey,
    privateKey,
    subject,
  };
};

// ==========================================
// REQUEST ORIGIN VALIDATION
// ==========================================

export const isAllowedPushOrigin = (req) => {
  const origin = req.get("origin");

  if (!origin || origin === "null") {
    return false;
  }

  try {
    const requestOrigin = new URL(origin).origin;

    if (requestOrigin !== origin) {
      return false;
    }

    const serverOrigin = new URL(
      `${req.protocol}://${req.get("host")}`
    ).origin;

    if (requestOrigin === serverOrigin) {
      return true;
    }

    // Allow local frontend during development
    if (process.env.NODE_ENV !== "production") {
      const frontendOrigin = new URL(
        process.env.FRONTEND_URL ||
          "http://localhost:5173"
      ).origin;

      return requestOrigin === frontendOrigin;
    }

    return false;

  } catch {
    return false;
  }
};