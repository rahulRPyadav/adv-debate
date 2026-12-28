import express from "express";
import mongoose from "mongoose";

import {
  getAnalytics,
  getStudentAnalytics,
} from "../controllers/analyticsController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin access only
router.use(protect);
router.use(authorize("admin"));

// Validate MongoDB student ID
router.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid student ID",
    });
  }

  next();
});

// Overall performance analytics
router.get("/", getAnalytics);

// Individual student analytics
router.get(
  "/student/:id",
  getStudentAnalytics
);

export default router;