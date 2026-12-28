import express from "express";

import {
  getAdminDashboard,
} from "../controllers/dashboardController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin access only
router.use(protect);
router.use(authorize("admin"));

// GET /api/dashboard
router.get("/", getAdminDashboard);

export default router;