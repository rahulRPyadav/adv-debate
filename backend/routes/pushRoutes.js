import express from "express";
import { rateLimit } from "express-rate-limit";

import {
  getPublicKey,
  getPushStatus,
  subscribePush,
  unsubscribePush,
} from "../controllers/pushController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

import {
  isAllowedPushOrigin,
} from "../utils/pushUtils.js";

const router = express.Router();

// Prevent caching
router.use((req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

// Authenticated users only
router.use(protect);
router.use(authorize("admin", "student"));

// Rate limiting
const pushLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: (req) => String(req.user._id),

  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

router.use(pushLimiter);

// Validate request origin
const validateOrigin = (req, res, next) => {
  if (!isAllowedPushOrigin(req)) {
    return res.status(403).json({
      success: false,
      message: "Invalid request origin",
    });
  }

  next();
};

// Get public VAPID key
router.get("/public-key", getPublicKey);

// Check subscription status
router.post("/status", validateOrigin, getPushStatus);

// Enable notifications
router.post("/subscribe", validateOrigin, subscribePush);

// Disable notifications
router.post("/unsubscribe", validateOrigin, unsubscribePush);

export default router;