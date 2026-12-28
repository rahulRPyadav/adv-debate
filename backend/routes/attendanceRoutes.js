import express from "express";
import mongoose from "mongoose";

import {
  getDebateAttendance,
  saveAttendance,
  getAttendanceHistory,
  getStudentAttendance,
} from "../controllers/attendanceController.js";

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
      message: "Invalid ID",
    });
  }

  next();
});

// All attendance history
router.get("/", getAttendanceHistory);

// Individual student attendance
router.get("/student/:id", getStudentAttendance);

// Debate attendance
router.get("/debate/:id", getDebateAttendance);

// Save or update attendance
router.put("/debate/:id", saveAttendance);

export default router;