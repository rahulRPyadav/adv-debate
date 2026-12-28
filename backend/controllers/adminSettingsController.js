import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { serializeUser } from "../utils/serializeUser.js";

const replyError = (res, status, message) =>
  res.status(status).json({ success: false, message });

const validCurrentPassword = (password) =>
  typeof password === "string" && password.length > 0 &&
  Buffer.byteLength(password, "utf8") <= 1024;

// The filter also handles existing database records without a stored version.
// Including the version in writes prevents stale sessions from updating settings.
const activeAdminFilter = (req) => {
  const version = req.authSessionVersion;
  return {
    _id: req.user._id,
    role: "admin",
    isActive: true,
    ...(version === 0
      ? { $or: [{ sessionVersion: 0 }, { sessionVersion: { $exists: false } }] }
      : { sessionVersion: version }),
  };
};

const clearSessionCookie = (res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
};

const getAdminWithPassword = (req) =>
  User.findOne(activeAdminFilter(req)).select("+password +sessionVersion");

export const getAdminSettings = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: serializeUser(req.user),
  });
};

export const updateAdminProfile = async (req, res) => {
  try {
    const { name, email, currentPassword } = req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100 ||
      typeof email !== "string" ||
      email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return replyError(res, 400, "Enter a valid name and email address");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const admin = await getAdminWithPassword(req);

    if (!admin) {
      return replyError(res, 401, "Session expired. Please log in again.");
    }

    const changingEmail = normalizedEmail !== admin.email;

    if (changingEmail) {
      if (!validCurrentPassword(currentPassword)) {
        return replyError(res, 400, "Enter your current password to change your email");
      }

      if (!(await bcrypt.compare(currentPassword, admin.password))) {
        return replyError(res, 400, "Current password is incorrect");
      }
    }

    // A unique index on email prevents races with other account updates.
    // Match the current email (and password for email changes) before writing.
    const updated = await User.findOneAndUpdate(
      {
        ...activeAdminFilter(req),
        email: admin.email,
        ...(changingEmail ? { password: admin.password } : {}),
      },
      { $set: { name: name.trim(), email: normalizedEmail } },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return replyError(res, 409, "Account changed. Refresh and try again.");
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated",
      user: serializeUser(updated),
    });
  } catch (error) {
    if (error.code === 11000) {
      return replyError(res, 409, "Email already in use");
    }
    console.error("Admin profile update failed");
    return replyError(res, 500, "Unable to update your profile");
  }
};

export const updateAdminPreferences = async (req, res) => {
  try {
    const { defaultDebateDuration, notificationRefreshSeconds } = req.body || {};

    if (
      !Number.isInteger(defaultDebateDuration) ||
      defaultDebateDuration < 5 ||
      defaultDebateDuration > 300 ||
      ![15, 30, 60, 120].includes(notificationRefreshSeconds)
    ) {
      return replyError(res, 400, "Invalid preferences. Duration must be 5–300 minutes.");
    }

    const updated = await User.findOneAndUpdate(
      activeAdminFilter(req),
      {
        $set: {
          "adminPreferences.defaultDebateDuration": defaultDebateDuration,
          "adminPreferences.notificationRefreshSeconds": notificationRefreshSeconds,
        },
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return replyError(res, 401, "Session expired. Please log in again.");
    }

    return res.status(200).json({
      success: true,
      message: "Preferences saved",
      user: serializeUser(updated),
    });
  } catch {
    console.error("Admin preferences update failed");
    return replyError(res, 500, "Unable to save preferences");
  }
};

export const changeAdminPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (!validCurrentPassword(currentPassword) || typeof newPassword !== "string") {
      return replyError(res, 400, "Current and new passwords are required");
    }

    if (newPassword.length < 12 || Buffer.byteLength(newPassword, "utf8") > 72) {
      return replyError(res, 400, "Use at least 12 characters and at most 72 UTF-8 bytes");
    }

    const admin = await getAdminWithPassword(req);

    if (!admin) {
      return replyError(res, 401, "Session expired. Please log in again.");
    }

    if (!(await bcrypt.compare(currentPassword, admin.password))) {
      return replyError(res, 400, "Current password is incorrect");
    }

    if (await bcrypt.compare(newPassword, admin.password)) {
      return replyError(res, 400, "New password must be different from current password");
    }

    // Query updates do not run the model's save hook: hash the new password here.
    // Change password and invalidate all existing JWTs in one atomic write.
    const passwordHash = await bcrypt.hash(newPassword, 12);
    const result = await User.updateOne(
      { ...activeAdminFilter(req), password: admin.password },
      { $set: { password: passwordHash }, $inc: { sessionVersion: 1 } }
    );

    if (!result.modifiedCount) {
      return replyError(res, 409, "Account changed. Refresh and try again.");
    }

    clearSessionCookie(res);
    return res.status(200).json({
      success: true,
      message: "Password changed. Sign in with your new password.",
    });
  } catch {
    console.error("Admin password change failed");
    return replyError(res, 500, "Unable to change password");
  }
};

export const revokeAdminSessions = async (req, res) => {
  try {
    const { currentPassword } = req.body || {};

    if (!validCurrentPassword(currentPassword)) {
      return replyError(res, 400, "Current password is required");
    }

    const admin = await getAdminWithPassword(req);

    if (!admin) {
      return replyError(res, 401, "Session expired. Please log in again.");
    }

    if (!(await bcrypt.compare(currentPassword, admin.password))) {
      return replyError(res, 400, "Current password is incorrect");
    }

    const result = await User.updateOne(
      { ...activeAdminFilter(req), password: admin.password },
      { $inc: { sessionVersion: 1 } }
    );

    if (!result.modifiedCount) {
      return replyError(res, 409, "Account changed. Refresh and try again.");
    }

    clearSessionCookie(res);
    return res.status(200).json({
      success: true,
      message: "Signed out of all sessions. Please log in again.",
    });
  } catch {
    console.error("Admin session revocation failed");
    return replyError(res, 500, "Unable to sign out of all sessions");
  }
};
