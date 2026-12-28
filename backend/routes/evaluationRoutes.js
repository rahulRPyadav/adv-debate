import express from "express";
import mongoose from "mongoose";

import {
  getDebateEvaluations,
  saveEvaluation,
  getEvaluationHistory,
  getStudentEvaluations,
} from "../controllers/evaluationController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin access only
router.use(protect);
router.use(authorize("admin"));

// Validate MongoDB IDs
const validateId = (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid ID",
    });
  }

  next();
};

router.param("id", validateId);
router.param("studentId", validateId);

// All evaluation history
router.get("/", getEvaluationHistory);

// Individual student performance
router.get(
  "/student/:id",
  getStudentEvaluations
);

// Debate-wise evaluations
router.get(
  "/debate/:id",
  getDebateEvaluations
);

// Save or update individual evaluation
router.put(
  "/debate/:id/student/:studentId",
  saveEvaluation
);

export default router;