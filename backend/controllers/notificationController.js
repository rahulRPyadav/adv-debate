import mongoose from "mongoose";

import Notification from "../models/Notification.js";
import User from "../models/User.js";

import {
  createNotifications,
} from "../utils/createNotification.js";

// ==========================================
// GET MY NOTIFICATIONS
// ==========================================

export const getNotifications = async (req, res) => {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const filter = req.query.filter || "all";

    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > 1000000 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    if (!["all", "unread", "read"].includes(filter)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification filter",
      });
    }

    const query = {
      recipient: req.user._id,
    };

    if (filter === "unread") {
      query.isRead = false;
    }

    if (filter === "read") {
      query.isRead = true;
    }

    const [notifications, total, unreadCount] =
      await Promise.all([
        Notification.find(query)
          .populate("sender", "name role")
          .populate("debate", "topic date status")
          .sort({ createdAt: -1, _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        Notification.countDocuments(query),

        Notification.countDocuments({
          recipient: req.user._id,
          isRead: false,
        }),
      ]);

    res.status(200).json({
      success: true,
      notifications,
      unreadCount,

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
      },
    });
  } catch (error) {
    console.error("Get notifications:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load notifications",
    });
  }
};

// ==========================================
// GET UNREAD COUNT
// ==========================================

export const getUnreadCount = async (req, res) => {
  try {
    const unreadCount =
      await Notification.countDocuments({
        recipient: req.user._id,
        isRead: false,
      });

    res.status(200).json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to load unread count",
    });
  }
};

// ==========================================
// MARK SINGLE NOTIFICATION AS READ
// ==========================================

export const markAsRead = async (req, res) => {
  try {
    const notification =
      await Notification.findOneAndUpdate(
        {
          _id: req.params.id,
          recipient: req.user._id,
          isRead: false,
        },
        {
          $set: {
            isRead: true,
            readAt: new Date(),
          },
        },
        {
          new: true,
        }
      );

    if (!notification) {
      const existing = await Notification.findOne({
        _id: req.params.id,
        recipient: req.user._id,
      });

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Notification not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Notification already read",
        notification: existing,
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update notification",
    });
  }
};

// ==========================================
// MARK ALL AS READ
// ==========================================

export const markAllAsRead = async (req, res) => {
  try {
    const result = await Notification.updateMany(
      {
        recipient: req.user._id,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      updatedCount: result.modifiedCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update notifications",
    });
  }
};

// ==========================================
// DELETE SINGLE NOTIFICATION
// ==========================================

export const deleteNotification = async (req, res) => {
  try {
    const notification =
      await Notification.findOneAndDelete({
        _id: req.params.id,
        recipient: req.user._id,
      });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to delete notification",
    });
  }
};

// ==========================================
// CLEAR READ NOTIFICATIONS
// ==========================================

export const clearReadNotifications = async (req, res) => {
  try {
    const result = await Notification.deleteMany({
      recipient: req.user._id,
      isRead: true,
    });

    res.status(200).json({
      success: true,
      message: "Read notifications cleared",
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to clear notifications",
    });
  }
};

// ==========================================
// ADMIN SEND ANNOUNCEMENT
// ==========================================

export const sendAnnouncement = async (req, res) => {
  try {
    const {
      title,
      message,
      audience = "all",
      studentIds = [],
    } = req.body;

    if (
      typeof title !== "string" ||
      typeof message !== "string" ||
      !title.trim() ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Title and message are required",
      });
    }

    if (
      title.trim().length > 150 ||
      message.trim().length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Title or message is too long",
      });
    }

    if (!["all", "selected"].includes(audience)) {
      return res.status(400).json({
        success: false,
        message: "Invalid announcement audience",
      });
    }

    const query = {
      role: "student",
      isActive: true,
    };

    let selectedIds = [];

    if (audience === "selected") {
      if (
        !Array.isArray(studentIds) ||
        !studentIds.length ||
        studentIds.some(
          (id) =>
            typeof id !== "string" ||
            !mongoose.isObjectIdOrHexString(id)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Select valid students",
        });
      }

      selectedIds = [
        ...new Set(
          studentIds.map((id) => id.toLowerCase())
        ),
      ];

      query._id = {
        $in: selectedIds,
      };
    }

    const students = await User.find(query)
      .select("_id")
      .lean();

    if (
      audience === "selected" &&
      students.length !== selectedIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more selected students are inactive or invalid",
      });
    }

    if (!students.length) {
      return res.status(400).json({
        success: false,
        message: "No eligible students found",
      });
    }

    const notifications = await createNotifications({
      recipients: students.map(
        (student) => student._id
      ),
      sender: req.user._id,
      type: "announcement",
      title: title.trim(),
      message: message.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Announcement sent successfully",
      recipientCount: notifications.length,
    });
  } catch (error) {
    console.error("Announcement:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to send announcement",
    });
  }
};