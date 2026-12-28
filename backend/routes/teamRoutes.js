import express from "express";
import mongoose from "mongoose";

import {
  getTeams,
  generateTeams,
  saveTeams,
  resetTeams,
} from "../controllers/teamController.js";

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

// Get saved teams
router.get("/:id", getTeams);

// Generate team preview
router.post("/:id/generate", generateTeams);

// Save teams
router.put("/:id", saveTeams);

// Reset teams
router.delete("/:id", resetTeams);

export default router;