import express from "express";
import { rateLimit } from "express-rate-limit";

import { globalSearch } from "../controllers/searchController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: (req) => String(req.user._id),

  message: {
    success: false,
    message: "Too many searches. Please try again shortly.",
  },
});

router.get("/", protect, searchLimiter, globalSearch);

export default router;