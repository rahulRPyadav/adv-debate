import express from "express";

import {
  getMyAchievements,
  getStudentAchievements,
} from "../controllers/achievementController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Authentication required
router.use(protect);

// Student: View own achievements
router.get(
  "/me",
  authorize("student"),
  getMyAchievements
);

// Admin: View any student's achievements
router.get(
  "/student/:id",
  authorize("admin"),
  getStudentAchievements
);

export default router;