import mongoose from "mongoose";
import Debate from "../models/Debate.js";
import User from "../models/User.js";
import { createNotifications } from "../utils/createNotification.js";

// ==========================================
// VALIDATE DEBATE DATA
// ==========================================

const validateDebate = async (body) => {
  const {
    topic,
    description = "",
    date,
    time,
    duration,
    participants = [],
  } = body;

  // Validate topic
  if (
    typeof topic !== "string" ||
    !topic.trim() ||
    topic.trim().length > 200
  ) {
    return { error: "Valid debate topic is required" };
  }

  // Validate description
  if (
    typeof description !== "string" ||
    description.length > 3000
  ) {
    return { error: "Invalid description" };
  }

  // Validate date
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return { error: "Valid debate date is required" };
  }

  const parsedDate = new Date(`${date}T00:00:00Z`);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    return { error: "Invalid debate date" };
  }

  // Validate time
  if (
    typeof time !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  ) {
    return { error: "Valid debate time is required" };
  }

  // Validate duration
  const minutes = Number(duration);

  if (
    !Number.isInteger(minutes) ||
    minutes < 5 ||
    minutes > 300
  ) {
    return {
      error: "Duration must be between 5 and 300 minutes",
    };
  }

  // Validate participants
  if (
    !Array.isArray(participants) ||
    participants.some(
      (id) =>
        typeof id !== "string" ||
        !mongoose.isObjectIdOrHexString(id)
    )
  ) {
    return { error: "Invalid participants" };
  }

  // Remove duplicate participants
  const uniqueParticipants = [
    ...new Set(
      participants.map((id) => id.toLowerCase())
    ),
  ];

  // Check active students
  const studentCount = await User.countDocuments({
    _id: { $in: uniqueParticipants },
    role: "student",
    isActive: true,
  });

  if (studentCount !== uniqueParticipants.length) {
    return {
      error: "One or more selected students are unavailable",
    };
  }

  return {
    data: {
      topic: topic.trim(),
      description: description.trim(),
      date,
      time,
      duration: minutes,
      participants: uniqueParticipants,
    },
  };
};

// ==========================================
// GET ALL DEBATES
// ==========================================

export const getDebates = async (req, res) => {
  try {
    const debates = await Debate.find()
      .populate(
        "participants",
        "name email studentId isActive"
      )
      .populate(
        "teamA",
        "name email studentId isActive"
      )
      .populate(
        "teamB",
        "name email studentId isActive"
      )
      .populate("createdBy", "name email")
      .sort({ date: -1, time: -1 });

    res.status(200).json({
      success: true,
      count: debates.length,
      debates,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch debates",
    });
  }
};

// ==========================================
// CREATE DEBATE
// ==========================================

export const createDebate = async (req, res) => {
  try {
    const result = await validateDebate(req.body);

    if (result.error) {
      return res.status(400).json({
        success: false,
        message: result.error,
      });
    }

    const debate = await Debate.create({
      ...result.data,
      createdBy: req.user._id,

      // Default team information
      teamA: [],
      teamB: [],
      teamsGenerated: false,
      teamsGeneratedAt: null,
    });

    await debate.populate(
      "participants",
      "name email studentId isActive"
    );

    if (result.data.participants.length) {
      await createNotifications({
        recipients: result.data.participants,
        sender: req.user._id,
        type: "debate",
        title: "New debate assigned",
        message: `You have been assigned to "${debate.topic}" on ${result.data.date} at ${result.data.time}. Check your debate schedule.`,
        debate: debate._id,
      }).catch((error) => {
        console.error("Automatic notification:", error.message);
      });
    }

    res.status(201).json({
      success: true,
      message: "Debate created successfully",
      debate,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to create debate",
    });
  }
};

// ==========================================
// GET SINGLE DEBATE
// ==========================================

export const getDebate = async (req, res) => {
  try {
    const debate = await Debate.findById(req.params.id)
      .populate(
        "participants",
        "name email studentId isActive"
      )
      .populate(
        "teamA",
        "name email studentId isActive"
      )
      .populate(
        "teamB",
        "name email studentId isActive"
      )
      .populate("createdBy", "name email");

    if (!debate) {
      return res.status(404).json({
        success: false,
        message: "Debate not found",
      });
    }

    res.status(200).json({
      success: true,
      debate,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch debate",
    });
  }
};

// ==========================================
// UPDATE DEBATE
// ==========================================

export const updateDebate = async (req, res) => {
  try {
    const debate = await Debate.findById(req.params.id);

    if (!debate) {
      return res.status(404).json({
        success: false,
        message: "Debate not found",
      });
    }

    // Only upcoming debates can be edited
    if (debate.status !== "upcoming") {
      return res.status(400).json({
        success: false,
        message: "Only upcoming debates can be edited",
      });
    }

    const result = await validateDebate(req.body);

    if (result.error) {
      return res.status(400).json({
        success: false,
        message: result.error,
      });
    }

    // Compare old and new participants
    const oldParticipants = debate.participants
      .map((id) => id.toString())
      .sort();

    const newParticipants = [
      ...result.data.participants,
    ].sort();

    const participantsChanged =
      JSON.stringify(oldParticipants) !==
      JSON.stringify(newParticipants);

    const updates = {
      ...result.data,
    };

    // Reset teams if participants have changed
    if (participantsChanged) {
      updates.teamA = [];
      updates.teamB = [];
      updates.teamsGenerated = false;
      updates.teamsGeneratedAt = null;
    }

    const updatedDebate = await Debate.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "upcoming",
        updatedAt: debate.updatedAt,
      },
      {
        $set: updates,
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate(
        "participants",
        "name email studentId isActive"
      )
      .populate(
        "teamA",
        "name email studentId isActive"
      )
      .populate(
        "teamB",
        "name email studentId isActive"
      )
      .populate("createdBy", "name email");

    if (!updatedDebate) {
      return res.status(409).json({
        success: false,
        message: "Debate has changed. Please refresh.",
      });
    }

    // Notify added, removed and retained participants separately.
    const oldSet = new Set(oldParticipants);
    const newSet = new Set(newParticipants);
    const added = newParticipants.filter((id) => !oldSet.has(id));
    const removed = oldParticipants.filter((id) => !newSet.has(id));
    const retained = newParticipants.filter((id) => oldSet.has(id));
    const detailsChanged =
      debate.topic !== result.data.topic ||
      (debate.description || "") !== result.data.description ||
      (debate.date instanceof Date
        ? debate.date.toISOString().slice(0, 10)
        : String(debate.date)) !== result.data.date ||
      debate.time !== result.data.time ||
      debate.duration !== result.data.duration;

    if (added.length) {
      await createNotifications({
        recipients: added,
        sender: req.user._id,
        type: "debate",
        title: "New debate assigned",
        message: `You have been assigned to "${updatedDebate.topic}" on ${result.data.date} at ${result.data.time}.`,
        debate: updatedDebate._id,
      }).catch((error) => {
        console.error("Automatic notification:", error.message);
      });
    }

    if (removed.length) {
      await createNotifications({
        recipients: removed,
        sender: req.user._id,
        type: "debate",
        title: "Debate assignment removed",
        message: `You are no longer assigned to "${debate.topic}".`,
        debate: null,
      }).catch((error) => {
        console.error("Automatic notification:", error.message);
      });
    }

    if (retained.length && (participantsChanged || detailsChanged)) {
      await createNotifications({
        recipients: retained,
        sender: req.user._id,
        type: "debate",
        title: "Debate updated",
        message: `Details for "${updatedDebate.topic}" have changed. Schedule: ${result.data.date} at ${result.data.time}.${participantsChanged ? " Team assignments have been reset." : ""}`,
        debate: updatedDebate._id,
      }).catch((error) => {
        console.error("Automatic notification:", error.message);
      });
    }

    res.status(200).json({
      success: true,
      message: participantsChanged
        ? "Debate updated successfully. Teams have been reset."
        : "Debate updated successfully",
      debate: updatedDebate,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update debate",
    });
  }
};

// ==========================================
// UPDATE DEBATE STATUS
// ==========================================

export const updateDebateStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const debate = await Debate.findById(req.params.id);

    if (!debate) {
      return res.status(404).json({
        success: false,
        message: "Debate not found",
      });
    }

    // Allowed status transitions
    const allowedTransitions = {
      upcoming: ["ongoing", "cancelled"],
      ongoing: ["completed", "cancelled"],
      completed: [],
      cancelled: [],
    };

    if (
      !allowedTransitions[debate.status].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid debate status transition",
      });
    }

    // ======================================
    // VALIDATION BEFORE STARTING DEBATE
    // ======================================

    if (status === "ongoing") {

      // Minimum participants required
      if (debate.participants.length < 2) {
        return res.status(400).json({
          success: false,
          message: "At least two participants are required",
        });
      }

      // Teams must be generated and saved
      if (!debate.teamsGenerated) {
        return res.status(400).json({
          success: false,
          message:
            "Please generate and save teams before starting the debate",
        });
      }

      // Get team members
      const teamMembers = [
        ...debate.teamA,
        ...debate.teamB,
      ].map((id) => id.toString());

      // Check duplicate students
      const uniqueMembers = new Set(teamMembers);

      // Validate team assignments
      if (
        !debate.teamA.length ||
        !debate.teamB.length ||
        Math.abs(
          debate.teamA.length - debate.teamB.length
        ) > 1 ||
        teamMembers.length !== debate.participants.length ||
        uniqueMembers.size !== teamMembers.length ||
        debate.participants.some(
          (id) => !uniqueMembers.has(id.toString())
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid team assignments. Please regenerate teams.",
        });
      }

      // Check active participants
      const activeCount = await User.countDocuments({
        _id: { $in: debate.participants },
        role: "student",
        isActive: true,
      });

      if (activeCount !== debate.participants.length) {
        return res.status(400).json({
          success: false,
          message:
            "Remove inactive participants before starting",
        });
      }
    }

    // ======================================
    // UPDATE STATUS AND TIMESTAMPS
    // ======================================

    const updates = { status };

    // Record actual start time
    if (status === "ongoing") {
      updates.startedAt = new Date();
    }

    // Record actual completion time
    if (status === "completed") {
      updates.completedAt = new Date();
    }

    const updatedDebate = await Debate.findOneAndUpdate(
      {
        _id: req.params.id,
        status: debate.status,
        updatedAt: debate.updatedAt,
      },
      {
        $set: updates,
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate(
        "participants",
        "name email studentId isActive"
      )
      .populate(
        "teamA",
        "name email studentId isActive"
      )
      .populate(
        "teamB",
        "name email studentId isActive"
      )
      .populate("createdBy", "name email");

    if (!updatedDebate) {
      return res.status(409).json({
        success: false,
        message: "Debate has changed. Please refresh.",
      });
    }

    const statusMessages = {
      ongoing: { title: "Debate started", message: `"${updatedDebate.topic}" is now in progress.` },
      completed: { title: "Debate completed", message: `"${updatedDebate.topic}" has been completed. Check your portal for updates.` },
      cancelled: { title: "Debate cancelled", message: `"${updatedDebate.topic}" has been cancelled.` },
    };

    await createNotifications({
      recipients: debate.participants,
      sender: req.user._id,
      type: "debate",
      title: statusMessages[status].title,
      message: statusMessages[status].message,
      debate: updatedDebate._id,
    }).catch((error) => {
      console.error("Automatic notification:", error.message);
    });

    res.status(200).json({
      success: true,
      message: `Debate ${status} successfully`,
      debate: updatedDebate,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update debate status",
    });
  }
};