import express from "express";
import mongoose from "mongoose";
import { rateLimit } from "express-rate-limit";

import {
  getDashboard,
  getMyDebates,
  getMyDebate,
  getMyAttendance,
  getMyPerformance,
  getMyResults,
  getMyFeedback,
  getLeaderboard,
  getMyProfile,
  changePassword,
} from "../controllers/studentPortalController.js";

import {
  getMyPhoto,
  updateMyPhoto,
  removeMyPhoto,
} from "../controllers/studentPhotoController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Student access only
router.use(protect);
router.use(authorize("student"));

// Validate MongoDB debate ID
router.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid debate ID",
    });
  }

  next();
});

// Password change rate limiter
const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: (req) => String(req.user._id),

  message: {
    success: false,
    message:
      "Too many password change attempts. Please try again later.",
  },
});

// Profile photo rate limiter
const photoLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: (req) => String(req.user._id),

  message: {
    success: false,
    message:
      "Too many photo updates. Please try again later.",
  },
});

// Dashboard
router.get("/dashboard", getDashboard);

// Debates and teams
router.get("/debates", getMyDebates);
router.get("/debates/:id", getMyDebate);

// Attendance
router.get("/attendance", getMyAttendance);

// Performance
router.get("/performance", getMyPerformance);

// Published results
router.get("/results", getMyResults);

// Feedback
router.get("/feedback", getMyFeedback);

// Leaderboard
router.get("/leaderboard", getLeaderboard);

// Profile
router.get("/profile", getMyProfile);

// Profile photo
router.get("/profile-photo", getMyPhoto);

router.patch(
  "/profile-photo",
  photoLimiter,
  updateMyPhoto
);

router.delete(
  "/profile-photo",
  photoLimiter,
  removeMyPhoto
);

// Password change
router.patch(
  "/change-password",
  passwordLimiter,
  changePassword
);

export default router;