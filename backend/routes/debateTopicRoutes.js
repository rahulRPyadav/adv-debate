import express from "express";

import {
  getTopics,
  createTopic,
  updateTopic,
  archiveTopic,
} from "../controllers/debateTopicController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin access only
router.use(protect);
router.use(authorize("admin"));

router.get("/", getTopics);

router.post("/", createTopic);

router.put("/:id", updateTopic);

router.patch("/:id/archive", archiveTopic);

export default router;