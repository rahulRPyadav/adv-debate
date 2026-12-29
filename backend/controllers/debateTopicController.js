import mongoose from "mongoose";
import DebateTopic from "../models/DebateTopic.js";

const categories = [
  "general",
  "education",
  "technology",
  "science",
  "society",
  "environment",
  "economy",
  "politics",
  "ethics",
  "health",
  "other",
];

const difficulties = [
  "beginner",
  "intermediate",
  "advanced",
];

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validateTopic = (body) => {
  const {
    title,
    description = "",
    category = "general",
    difficulty = "intermediate",
  } = body || {};

  if (
    typeof title !== "string" ||
    title.trim().length < 3 ||
    title.trim().length > 200 ||
    typeof description !== "string" ||
    description.length > 3000 ||
    !categories.includes(category) ||
    !difficulties.includes(difficulty)
  ) {
    return null;
  }

  return {
    title: title.trim(),
    description: description.trim(),
    category,
    difficulty,
  };
};

// ==========================================
// GET TOPICS
// ==========================================

export const getTopics = async (req, res) => {
  try {
    const search =
      typeof req.query.q === "string"
        ? req.query.q.trim()
        : "";

    const category = req.query.category || "all";
    const difficulty = req.query.difficulty || "all";
    const status = req.query.status || "active";

    if (
      search.length > 100 ||
      (category !== "all" &&
        !categories.includes(category)) ||
      (difficulty !== "all" &&
        !difficulties.includes(difficulty)) ||
      !["active", "archived", "all"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid search filters",
      });
    }

    const page = Math.min(
      Math.max(
        Number.parseInt(req.query.page, 10) || 1,
        1
      ),
      10000
    );

    const limit = Math.min(
      Math.max(
        Number.parseInt(req.query.limit, 10) || 20,
        1
      ),
      100
    );

    const filter = {};

    if (status !== "all") {
      filter.isArchived = status === "archived";
    }

    if (category !== "all") {
      filter.category = category;
    }

    if (difficulty !== "all") {
      filter.difficulty = difficulty;
    }

    if (search) {
      const regex = new RegExp(
        escapeRegex(search),
        "i"
      );

      filter.$or = [
        { title: regex },
        { description: regex },
      ];
    }

    const [topics, total] = await Promise.all([
      DebateTopic.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      DebateTopic.countDocuments(filter),
    ]);

    res.set("Cache-Control", "private, no-store");

    return res.status(200).json({
      success: true,
      topics,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });

  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load debate topics",
    });
  }
};

// ==========================================
// CREATE TOPIC
// ==========================================

export const createTopic = async (req, res) => {
  try {
    const data = validateTopic(req.body);

    if (!data) {
      return res.status(400).json({
        success: false,
        message: "Invalid topic information",
      });
    }

    const topic = await DebateTopic.create({
      ...data,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Topic added successfully",
      topic,
    });

  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to create topic",
    });
  }
};

// ==========================================
// UPDATE TOPIC
// ==========================================

export const updateTopic = async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid topic ID",
      });
    }

    const data = validateTopic(req.body);

    if (!data) {
      return res.status(400).json({
        success: false,
        message: "Invalid topic information",
      });
    }

    const topic = await DebateTopic.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Topic updated successfully",
      topic,
    });

  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to update topic",
    });
  }
};

// ==========================================
// ARCHIVE OR RESTORE TOPIC
// ==========================================

export const archiveTopic = async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid topic ID",
      });
    }

    const { isArchived } = req.body || {};

    if (typeof isArchived !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Invalid archive status",
      });
    }

    const topic = await DebateTopic.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          isArchived,
          archivedAt: isArchived ? new Date() : null,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!topic) {
      return res.status(404).json({
        success: false,
        message: "Topic not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isArchived
        ? "Topic archived successfully"
        : "Topic restored successfully",
      topic,
    });

  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to update topic status",
    });
  }
};