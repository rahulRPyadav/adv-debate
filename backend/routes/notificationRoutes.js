import express from "express";
import mongoose from "mongoose";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearReadNotifications,
  sendAnnouncement,
} from "../controllers/notificationController.js";

const router = express.Router();

// Authentication required
router.use(protect);

// Validate notification ID
router.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid notification ID",
    });
  }

  next();
});

// ==========================================
// ADMIN & STUDENT ROUTES
// ==========================================

router.get("/", getNotifications);

router.get("/unread-count", getUnreadCount);

router.patch("/read-all", markAllAsRead);

router.delete("/clear-read", clearReadNotifications);

// ==========================================
// ADMIN ONLY ROUTES
// ==========================================

router.post(
  "/announcement",
  authorize("admin"),
  sendAnnouncement
);

// ==========================================
// INDIVIDUAL NOTIFICATION ROUTES
// ==========================================

router.patch("/:id/read", markAsRead);

router.delete("/:id", deleteNotification);

export default router;