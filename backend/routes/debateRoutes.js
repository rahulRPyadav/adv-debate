import express from "express";
import mongoose from "mongoose";

import {
  getDebates,
  createDebate,
  getDebate,
  updateDebate,
  updateDebateStatus,
} from "../controllers/debateController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin access only
router.use(protect);
router.use(authorize("admin"));

// Validate debate ID
router.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid debate ID",
    });
  }

  next();
});

// Debate collection
router
  .route("/")
  .get(getDebates)
  .post(createDebate);

// Individual debate
router
  .route("/:id")
  .get(getDebate)
  .put(updateDebate);

// Update status
router.patch("/:id/status", updateDebateStatus);

export default router;