import express from "express";
import mongoose from "mongoose";

import {
  previewResult,
  publishResult,
  getResults,
  getResult,
  getLeaderboard,
} from "../controllers/resultController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin access only
router.use(protect);
router.use(authorize("admin"));

// Validate MongoDB ID
router.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid debate ID",
    });
  }

  next();
});

// Overall leaderboard
router.get(
  "/leaderboard",
  getLeaderboard
);

// All published results
router.get(
  "/",
  getResults
);

// Preview result
router.get(
  "/debate/:id/preview",
  previewResult
);

// Publish result
router.post(
  "/debate/:id/publish",
  publishResult
);

// Single published result
router.get(
  "/debate/:id",
  getResult
);

export default router;