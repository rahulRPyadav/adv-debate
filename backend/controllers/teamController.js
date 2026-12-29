import mongoose from "mongoose";
import { randomInt } from "node:crypto";

import Debate from "../models/Debate.js";
import User from "../models/User.js";
import Result from "../models/Result.js";

import { createNotifications } from "../utils/createNotification.js";

// ==========================================
// FISHER-YATES SHUFFLE
// ==========================================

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

const roundScore = (value) =>
  Math.round(value * 100) / 100;

// ==========================================
// POPULATE TEAM MEMBERS
// ==========================================

const populateTeams = (query) => {
  return query
    .populate("teamA", "name email studentId isActive")
    .populate("teamB", "name email studentId isActive")
    .populate(
      "participants",
      "name email studentId isActive"
    );
};

// ==========================================
// VALIDATE PARTICIPANTS
// ==========================================

const validateParticipants = async (participants) => {
  const count = await User.countDocuments({
    _id: { $in: participants },
    role: "student",
    isActive: true,
  });

  return count === participants.length;
};

// ==========================================
// GET STUDENT PERFORMANCE HISTORY
// ==========================================

const getPerformanceHistory = async (
  students,
  currentDebateId
) => {
  const studentIds = students.map(
    (student) => student._id
  );

  const records = await Result.aggregate([
    {
      $match: {
        debate: { $ne: currentDebateId },
        publishedAt: {
          $type: "date",
          $lte: new Date(),
        },
        "rankings.student": {
          $in: studentIds,
        },
      },
    },
    {
      $unwind: "$rankings",
    },
    {
      $match: {
        "rankings.student": {
          $in: studentIds,
        },
        "rankings.totalScore": {
          $type: "number",
          $gte: 0,
          $lte: 100,
        },
      },
    },
    {
      $group: {
        _id: "$rankings.student",

        averageScore: {
          $avg: "$rankings.totalScore",
        },

        debatesPlayed: {
          $sum: 1,
        },
      },
    },
  ]);

  return new Map(
    records.map((record) => [
      String(record._id),
      {
        averageScore: roundScore(record.averageScore),
        debatesPlayed: record.debatesPlayed,
      },
    ])
  );
};

// ==========================================
// RANDOM TEAM GENERATION
// ==========================================

const generateRandomTeams = (students) => {
  const shuffled = shuffleArray(students);

  const middle = Math.ceil(shuffled.length / 2);

  return {
    teamA: shuffled.slice(0, middle),
    teamB: shuffled.slice(middle),
  };
};

// ==========================================
// SMART TEAM OPTIMIZATION
// ==========================================

const optimizeTeams = (teamA, teamB) => {
  const score = (student) =>
    student.performance.estimatedScore;

  let totalA = teamA.reduce(
    (sum, student) => sum + score(student),
    0
  );

  let totalB = teamB.reduce(
    (sum, student) => sum + score(student),
    0
  );

  const averageDifference = (a, b) =>
    Math.abs(
      a / teamA.length - b / teamB.length
    );

  let checks = 0;
  const maxChecks = 100000;

  // Improve balance by swapping students.
  for (let pass = 0; pass < 8; pass++) {
    let bestSwap = null;

    let bestDifference = averageDifference(
      totalA,
      totalB
    );

    if (bestDifference < 0.005) break;

    for (
      let i = 0;
      i < teamA.length && checks < maxChecks;
      i++
    ) {
      for (
        let j = 0;
        j < teamB.length && checks < maxChecks;
        j++
      ) {
        checks++;

        const change =
          score(teamB[j]) - score(teamA[i]);

        const newTotalA = totalA + change;
        const newTotalB = totalB - change;

        const difference = averageDifference(
          newTotalA,
          newTotalB
        );

        if (difference < bestDifference - 0.000001) {
          bestDifference = difference;

          bestSwap = {
            i,
            j,
            newTotalA,
            newTotalB,
          };
        }
      }
    }

    if (!bestSwap) break;

    const { i, j, newTotalA, newTotalB } =
      bestSwap;

    [teamA[i], teamB[j]] = [
      teamB[j],
      teamA[i],
    ];

    totalA = newTotalA;
    totalB = newTotalB;

    if (checks >= maxChecks) break;
  }

  return {
    teamA,
    teamB,
  };
};

// ==========================================
// SMART BALANCED TEAMS
// ==========================================

const generateSmartTeams = async (
  students,
  debateId
) => {
  const history = await getPerformanceHistory(
    students,
    debateId
  );

  const knownScores = [...history.values()].map(
    (record) => record.averageScore
  );

  const hasHistory = knownScores.length > 0;

  // Estimate for students without previous results.
  const fallbackScore = hasHistory
    ? roundScore(
        knownScores.reduce(
          (sum, score) => sum + score,
          0
        ) / knownScores.length
      )
    : 50;

  const scoredStudents = students.map((student) => {
    const record = history.get(
      String(student._id)
    );

    return {
      ...student,

      performance: {
        averageScore:
          record?.averageScore ?? null,

        debatesPlayed:
          record?.debatesPlayed ?? 0,

        estimatedScore:
          record?.averageScore ?? fallbackScore,

        isEstimated: !record,
      },
    };
  });

  let teamA = [];
  let teamB = [];

  // No performance history: use random teams.
  if (!hasHistory) {
    const randomTeams =
      generateRandomTeams(scoredStudents);

    teamA = randomTeams.teamA;
    teamB = randomTeams.teamB;
  } else {
    // Shuffle first so equally scored students
    // are not always assigned to the same team.
    const sorted = shuffleArray(scoredStudents).sort(
      (a, b) =>
        b.performance.estimatedScore -
        a.performance.estimatedScore
    );

    const capacityA = Math.ceil(sorted.length / 2);
    const capacityB = Math.floor(sorted.length / 2);

    let totalA = 0;
    let totalB = 0;

    const projectedDifference = (
      sumA,
      sumB,
      countA,
      countB
    ) => {
      const projectedA =
        (
          sumA +
          (capacityA - countA) * fallbackScore
        ) / capacityA;

      const projectedB =
        (
          sumB +
          (capacityB - countB) * fallbackScore
        ) / capacityB;

      return Math.abs(projectedA - projectedB);
    };

    for (const student of sorted) {
      const score =
        student.performance.estimatedScore;

      let assignToA;

      if (teamA.length >= capacityA) {
        assignToA = false;
      } else if (teamB.length >= capacityB) {
        assignToA = true;
      } else {
        const differenceA = projectedDifference(
          totalA + score,
          totalB,
          teamA.length + 1,
          teamB.length
        );

        const differenceB = projectedDifference(
          totalA,
          totalB + score,
          teamA.length,
          teamB.length + 1
        );

        assignToA =
          Math.abs(differenceA - differenceB) < 0.000001
            ? randomInt(2) === 0
            : differenceA < differenceB;
      }

      if (assignToA) {
        teamA.push(student);
        totalA += score;
      } else {
        teamB.push(student);
        totalB += score;
      }
    }

    const optimized = optimizeTeams(
      teamA,
      teamB
    );

    teamA = optimized.teamA;
    teamB = optimized.teamB;
  }

  // ==========================================
  // TEAM BALANCE STATISTICS
  // ==========================================

  const summarizeTeam = (team) => {
    const totalScore = team.reduce(
      (sum, student) =>
        sum + student.performance.estimatedScore,
      0
    );

    return {
      totalStudents: team.length,

      averageScore: roundScore(
        totalScore / team.length
      ),

      experiencedStudents: team.filter(
        (student) =>
          student.performance.debatesPlayed > 0
      ).length,

      newStudents: team.filter(
        (student) =>
          student.performance.isEstimated
      ).length,
    };
  };

  const statsA = summarizeTeam(teamA);
  const statsB = summarizeTeam(teamB);

  return {
    teamA,
    teamB,

    balance: {
      teamA: statsA,
      teamB: statsB,

      scoreDifference: roundScore(
        Math.abs(
          statsA.averageScore -
          statsB.averageScore
        )
      ),

      hasHistory,

      studentsWithHistory: history.size,

      studentsWithoutHistory:
        students.length - history.size,

      fallbackScore,
    },
  };
};

// ==========================================
// GET SAVED TEAMS
// ==========================================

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

    return res.status(200).json({
      success: true,
      debate,
    });
  } catch (error) {
    console.error(error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch teams",
    });
  }
};

// ==========================================
// GENERATE TEAM PREVIEW
// ==========================================

export const generateTeams = async (req, res) => {
  try {
    const mode =
      req.body?.mode === undefined
        ? "random"
        : req.body.mode;

    if (!["random", "smart"].includes(mode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team generation mode",
      });
    }

    const debate = await Debate.findById(
      req.params.id
    );

    if (!debate) {
      return res.status(404).json({
        success: false,
        message: "Debate not found",
      });
    }

    if (debate.status !== "upcoming") {
      return res.status(400).json({
        success: false,
        message:
          "Teams can only be generated for upcoming debates",
      });
    }

    if (debate.participants.length < 2) {
      return res.status(400).json({
        success: false,
        message:
          "At least two participants are required",
      });
    }

    const students = await User.find({
      _id: { $in: debate.participants },
      role: "student",
      isActive: true,
    })
      .select("name email studentId isActive")
      .lean();

    if (students.length !== debate.participants.length) {
      return res.status(400).json({
        success: false,
        message:
          "Remove inactive participants before generating teams",
      });
    }

    const generated =
      mode === "smart"
        ? await generateSmartTeams(
            students,
            debate._id
          )
        : generateRandomTeams(students);

    const usedRandomFallback =
      mode === "smart" &&
      !generated.balance?.hasHistory;

    return res.status(200).json({
      success: true,

      message: usedRandomFallback
        ? "No performance history found. Random teams generated."
        : mode === "smart"
        ? "Smart teams generated successfully"
        : "Random teams generated successfully",

      mode,

      effectiveMode: usedRandomFallback
        ? "random"
        : mode,

      teamA: generated.teamA,
      teamB: generated.teamB,

      balance: generated.balance || null,

      totalParticipants: students.length,

      saved: false,
    });
  } catch (error) {
    console.error(error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to generate teams",
    });
  }
};

// ==========================================
// SAVE GENERATED OR MANUAL TEAMS
// ==========================================

export const saveTeams = async (req, res) => {
  try {
    const { teamA, teamB } = req.body || {};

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

    const uniqueMembers = new Set(
      normalizedMembers
    );

    if (uniqueMembers.size !== normalizedMembers.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate students are not allowed",
      });
    }

    if (Math.abs(teamA.length - teamB.length) > 1) {
      return res.status(400).json({
        success: false,
        message:
          "Teams must have balanced student counts",
      });
    }

    const debate = await Debate.findById(
      req.params.id
    );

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
        message:
          "Teams must include every selected participant exactly once",
      });
    }

    const valid = await validateParticipants(
      participantIds
    );

    if (!valid) {
      return res.status(400).json({
        success: false,
        message:
          "One or more participants are inactive",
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

    // Avoid duplicate notifications.
    const oldA = new Set(
      debate.teamA.map((id) => id.toString())
    );

    const oldB = new Set(
      debate.teamB.map((id) => id.toString())
    );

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
        console.error(
          "Automatic notification:",
          error.message
        );
      });

      await createNotifications({
        recipients: normalizedB,
        sender: req.user._id,
        type: "team",
        title: "Team B assigned",
        message: `You are assigned to Team B for "${updatedDebate.topic}". Check your team details.`,
        debate: updatedDebate._id,
      }).catch((error) => {
        console.error(
          "Automatic notification:",
          error.message
        );
      });
    }

    return res.status(200).json({
      success: true,
      message: "Teams saved successfully",
      debate: updatedDebate,
    });
  } catch (error) {
    console.error(error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to save teams",
    });
  }
};

// ==========================================
// RESET SAVED TEAMS
// ==========================================

export const resetTeams = async (req, res) => {
  try {
    const previousDebate = await Debate.findById(
      req.params.id
    );

    if (
      !previousDebate ||
      previousDebate.status !== "upcoming"
    ) {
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
        console.error(
          "Automatic notification:",
          error.message
        );
      });
    }

    return res.status(200).json({
      success: true,
      message: "Teams reset successfully",
      debate,
    });
  } catch (error) {
    console.error(error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to reset teams",
    });
  }
};