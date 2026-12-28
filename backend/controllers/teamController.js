import mongoose from "mongoose";
import { randomInt } from "node:crypto";

import Debate from "../models/Debate.js";
import User from "../models/User.js";
import { createNotifications } from "../utils/createNotification.js";

// Fisher-Yates shuffle algorithm
const shuffleArray = (array) => {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);

    [shuffled[i], shuffled[j]] = [
      shuffled[j],
      shuffled[i],
    ];
  }

  return shuffled;
};

// Populate team members
const populateTeams = (query) => {
  return query
    .populate("teamA", "name email studentId isActive")
    .populate("teamB", "name email studentId isActive")
    .populate(
      "participants",
      "name email studentId isActive"
    );
};

// Check active participants
const validateParticipants = async (participants) => {
  const count = await User.countDocuments({
    _id: { $in: participants },
    role: "student",
    isActive: true,
  });

  return count === participants.length;
};

// Get saved teams
export const getTeams = async (req, res) => {
  try {
    const debate = await populateTeams(
      Debate.findById(req.params.id)
    );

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
      message: "Unable to fetch teams",
    });
  }
};

// Generate random team preview
export const generateTeams = async (req, res) => {
  try {
    const debate = await Debate.findById(req.params.id);

    if (!debate) {
      return res.status(404).json({
        success: false,
        message: "Debate not found",
      });
    }

    if (debate.status !== "upcoming") {
      return res.status(400).json({
        success: false,
        message: "Teams can only be generated for upcoming debates",
      });
    }

    if (debate.participants.length < 2) {
      return res.status(400).json({
        success: false,
        message: "At least two participants are required",
      });
    }

    const students = await User.find({
      _id: { $in: debate.participants },
      role: "student",
      isActive: true,
    }).select("name email studentId isActive");

    if (students.length !== debate.participants.length) {
      return res.status(400).json({
        success: false,
        message: "Remove inactive participants before generating teams",
      });
    }

    const shuffled = shuffleArray(students);

    const middle = Math.ceil(shuffled.length / 2);

    const teamA = shuffled.slice(0, middle);
    const teamB = shuffled.slice(middle);

    res.status(200).json({
      success: true,
      message: "Teams generated successfully",
      teamA,
      teamB,
      totalParticipants: students.length,
      saved: false,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to generate teams",
    });
  }
};

// Save generated or manually adjusted teams
export const saveTeams = async (req, res) => {
  try {
    const { teamA, teamB } = req.body;

    if (
      !Array.isArray(teamA) ||
      !Array.isArray(teamB)
    ) {
      return res.status(400).json({
        success: false,
        message: "Both teams are required",
      });
    }

    if (!teamA.length || !teamB.length) {
      return res.status(400).json({
        success: false,
        message: "Both teams must contain students",
      });
    }

    const allMembers = [...teamA, ...teamB];

    if (
      allMembers.some(
        (id) =>
          typeof id !== "string" ||
          !mongoose.isObjectIdOrHexString(id)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const normalizedA = teamA.map(
      (id) => id.toLowerCase()
    );

    const normalizedB = teamB.map(
      (id) => id.toLowerCase()
    );

    const normalizedMembers = [
      ...normalizedA,
      ...normalizedB,
    ];

    const uniqueMembers = new Set(normalizedMembers);

    if (uniqueMembers.size !== normalizedMembers.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate students are not allowed",
      });
    }

    if (Math.abs(teamA.length - teamB.length) > 1) {
      return res.status(400).json({
        success: false,
        message: "Teams must have balanced student counts",
      });
    }

    const debate = await Debate.findById(req.params.id);

    if (!debate) {
      return res.status(404).json({
        success: false,
        message: "Debate not found",
      });
    }

    if (debate.status !== "upcoming") {
      return res.status(400).json({
        success: false,
        message: "Teams are locked for this debate",
      });
    }

    const participantIds = debate.participants.map(
      (id) => id.toString()
    );

    if (
      normalizedMembers.length !== participantIds.length ||
      participantIds.some(
        (id) => !uniqueMembers.has(id)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Teams must include every selected participant exactly once",
      });
    }

    const valid = await validateParticipants(
      participantIds
    );

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "One or more participants are inactive",
      });
    }

    const updatedDebate = await populateTeams(
      Debate.findOneAndUpdate(
        {
          _id: debate._id,
          status: "upcoming",
          updatedAt: debate.updatedAt,
        },
        {
          $set: {
            teamA: normalizedA,
            teamB: normalizedB,
            teamsGenerated: true,
            teamsGeneratedAt: new Date(),
          },
        },
        {
          new: true,
          runValidators: true,
        }
      )
    );

    if (!updatedDebate) {
      return res.status(409).json({
        success: false,
        message: "Debate has changed. Please refresh.",
      });
    }

    // Avoid duplicate alerts when identical team assignments are saved.
    const oldA = new Set(debate.teamA.map((id) => id.toString()));
    const oldB = new Set(debate.teamB.map((id) => id.toString()));
    const changed =
      !debate.teamsGenerated ||
      oldA.size !== normalizedA.length ||
      oldB.size !== normalizedB.length ||
      normalizedA.some((id) => !oldA.has(id)) ||
      normalizedB.some((id) => !oldB.has(id));

    if (changed) {
      await createNotifications({
        recipients: normalizedA,
        sender: req.user._id,
        type: "team",
        title: "Team A assigned",
        message: `You are assigned to Team A for "${updatedDebate.topic}". Check your team details.`,
        debate: updatedDebate._id,
      }).catch((error) => {
        console.error("Automatic notification:", error.message);
      });
      await createNotifications({
        recipients: normalizedB,
        sender: req.user._id,
        type: "team",
        title: "Team B assigned",
        message: `You are assigned to Team B for "${updatedDebate.topic}". Check your team details.`,
        debate: updatedDebate._id,
      }).catch((error) => {
        console.error("Automatic notification:", error.message);
      });
    }

    res.status(200).json({
      success: true,
      message: "Teams saved successfully",
      debate: updatedDebate,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to save teams",
    });
  }
};

// Reset saved teams
export const resetTeams = async (req, res) => {
  try {
    const previousDebate = await Debate.findById(req.params.id);

    if (!previousDebate || previousDebate.status !== "upcoming") {
      return res.status(404).json({
        success: false,
        message: "Upcoming debate not found",
      });
    }

    const debate = await populateTeams(
      Debate.findOneAndUpdate(
        {
          _id: req.params.id,
          status: "upcoming",
          updatedAt: previousDebate.updatedAt,
        },
        {
          $set: {
            teamA: [],
            teamB: [],
            teamsGenerated: false,
            teamsGeneratedAt: null,
          },
        },
        { new: true }
      )
    );

    if (!debate) {
      return res.status(409).json({
        success: false,
        message: "Debate has changed. Please refresh.",
      });
    }

    if (previousDebate.teamsGenerated) {
      await createNotifications({
        recipients: previousDebate.participants,
        sender: req.user._id,
        type: "team",
        title: "Team assignments reset",
        message: `Team assignments for "${debate.topic}" have been reset. Wait for the new teams to be assigned.`,
        debate: debate._id,
      }).catch((error) => {
        console.error("Automatic notification:", error.message);
      });
    }

    res.status(200).json({
      success: true,
      message: "Teams reset successfully",
      debate,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to reset teams",
    });
  }
};