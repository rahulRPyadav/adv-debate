import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please login first",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const user = await User.findById(decoded.id).select("+sessionVersion");

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account unavailable",
      });
    }

    // Existing tokens without a version are treated as version zero.
    const tokenVersion = decoded.sessionVersion ?? 0;
    const userVersion = user.sessionVersion ?? 0;

    if (!Number.isSafeInteger(tokenVersion) || tokenVersion < 0 || tokenVersion !== userVersion) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please log in again.",
      });
    }

    req.user = user;
    req.authSessionVersion = tokenVersion;
    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired session",
    });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    next();
  };
};