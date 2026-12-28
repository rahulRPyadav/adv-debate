import express from "express";
import { rateLimit } from "express-rate-limit";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  getAdminSettings,
  updateAdminProfile,
  updateAdminPreferences,
  changeAdminPassword,
  revokeAdminSessions,
} from "../controllers/adminSettingsController.js";

const router = express.Router();

router.use(protect, authorize("admin"));

const sensitiveActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many account updates. Try again later.",
  },
});

router.get("/", getAdminSettings);
router.patch("/profile", sensitiveActionLimiter, updateAdminProfile);
router.patch("/preferences", updateAdminPreferences);
router.patch("/password", sensitiveActionLimiter, changeAdminPassword);
router.post("/sessions/revoke", sensitiveActionLimiter, revokeAdminSessions);

export default router;
