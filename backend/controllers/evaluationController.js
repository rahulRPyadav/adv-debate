import mongoose from "mongoose";

import Evaluation from "../models/Evaluation.js";
import Debate from "../models/Debate.js";
import Attendance from "../models/Attendance.js";
import User from "../models/User.js";
import { createNotifications } from "../utils/createNotification.js";

// ==========================================
// EVALUATION PARAMETERS
// ==========================================

const scoreFields = [
  "communication",
  "confidence",
  "topicKnowledge",
  "logicalReasoning",
  "listeningRebuttal",
];

// ==========================================
// CALCULATE GRADE
// ==========================================

const calculateGrade = (totalScore) => {
  if (totalScore >= 90) {
    return {
      grade: "A+",
      performance: "Outstanding",
    };
  }

  if (totalScore >= 80) {
    return {
      grade: "A",
      performance: "Excellent",
    };
  }

  if (totalScore >= 70) {
    return {
      grade: "B+",
      performance: "Very Good",
    };
  }

  if (totalScore >= 60) {
    return {
      grade: "B",
      performance: "Good",
    };
  }

  if (totalScore >= 40) {
    return {
      grade: "C",
      performance: "Average",
    };
  }

  return {
    grade: "D",
    performance: "Needs Improvement",
  };
};

// ==========================================
// VALIDATE EVALUATION DATA
// ==========================================

const validateEvaluation = (body) => {
  const {
    scores,
    strengths = "",
    improvements = "",
    feedback = "",
  } = body;

  if (
    !scores ||
    typeof scores !== "object" ||
    Array.isArray(scores)
  ) {
    return {
      error: "Evaluation scores are required",
    };
  }

  const validatedScores = {};

  for (const field of scoreFields) {
    const value = scores[field];

    if (
      typeof value !== "number" ||
      !Number.isInteger(value) ||
      value < 0 ||
      value > 20
    ) {
      return {
        error: `${field} must be between 0 and 20`,
      };
    }

    validatedScores[field] = value;
  }

  if (
    typeof strengths !== "string" ||
    strengths.length > 2000
  ) {
    return {
      error: "Invalid strengths",
    };
  }

  if (
    typeof improvements !== "string" ||
    improvements.length > 2000
  ) {
    return {
      error: "Invalid improvement suggestions",
    };
  }

  if (
    typeof feedback !== "string" ||
    feedback.length > 3000
  ) {
    return {
      error: "Invalid feedback",
    };
  }

  const totalScore = Object.values(
    validatedScores
  ).reduce((sum, score) => sum + score, 0);

  const gradeData = calculateGrade(totalScore);

  return {
    data: {
      scores: validatedScores,
      totalScore,
      ...gradeData,
      strengths: strengths.trim(),
      improvements: improvements.trim(),
      feedback: feedback.trim(),
    },
  };
};

// ==========================================
// CALCULATE PERFORMANCE STATISTICS
// ==========================================

const calculateStats = (evaluations = []) => {
  const totalEvaluations = evaluations.length;

  if (totalEvaluations === 0) {
    return {
      totalEvaluations: 0,
      averageScore: null,
      highestScore: null,
      lowestScore: null,
      averageScores: null,
    };
  }

  const totals = evaluations.map(
    (item) => item.totalScore
  );

  const averageScore = Number(
    (
      totals.reduce((sum, score) => sum + score, 0) /
      totalEvaluations
    ).toFixed(2)
  );

  const averageScores = {};

  for (const field of scoreFields) {
    averageScores[field] = Number(
      (
        evaluations.reduce(
          (sum, item) => sum + item.scores[field],
          0
        ) / totalEvaluations
      ).toFixed(2)
    );
  }

  return {
    totalEvaluations,
    averageScore,
    highestScore: Math.max(...totals),
    lowestScore: Math.min(...totals),
    averageScores,
    ...calculateGrade(averageScore),
  };
};

// ==========================================
// GET EVALUATIONS BY DEBATE
// ==========================================

export const getDebateEvaluations = async (req, res) => {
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
      );

    if (!debate) {
      return res.status(404).json({
        success: false,
        message: "Debate not found",
      });
    }

    const attendance = await Attendance.findOne({
      debate: debate._id,
    }).populate(
      "records.student",
      "name email studentId isActive"
    );

    const evaluations = await Evaluation.find({
      debate: debate._id,
    })
      .populate(
        "student",
        "name email studentId isActive"
      )
      .populate("evaluatedBy", "name email")
      .sort({ totalScore: -1 });

    const presentStudents = attendance
      ? attendance.records.filter(
          (record) =>
            record.status === "present" &&
            record.student
        )
      : [];

    const presentIds = new Set(
      presentStudents.map(
        (record) => record.student._id.toString()
      )
    );

    const validEvaluations = evaluations.filter(
      (item) =>
        item.student &&
        presentIds.has(item.student._id.toString())
    );

    const evaluatedIds = new Set(
      validEvaluations.map(
        (item) => item.student._id.toString()
      )
    );

    const eligibleStudents = presentStudents.map(
      (record) => ({
        student: record.student,
        team: record.team,
        evaluated: evaluatedIds.has(
          record.student._id.toString()
        ),
      })
    );

    res.status(200).json({
      success: true,
      debate,
      attendanceMarked: Boolean(attendance),
      eligibleStudents,
      evaluations: validEvaluations,

      stats: {
        totalParticipants: debate.participants.length,
        eligibleStudents: eligibleStudents.length,
        evaluatedStudents: validEvaluations.length,
        pendingStudents:
          eligibleStudents.length -
          validEvaluations.length,
        ...calculateStats(validEvaluations),
      },
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch evaluations",
    });
  }
};

// ==========================================
// SAVE OR UPDATE STUDENT EVALUATION
// ==========================================

export const saveEvaluation = async (req, res) => {
  try {
    const {
      id: debateId,
      studentId,
    } = req.params;

    const result = validateEvaluation(req.body);

    if (result.error) {
      return res.status(400).json({
        success: false,
        message: result.error,
      });
    }

    const debate = await Debate.findById(debateId);

    if (!debate) {
      return res.status(404).json({
        success: false,
        message: "Debate not found",
      });
    }

    // Evaluation is allowed only for started debates
    if (
      !["ongoing", "completed"].includes(debate.status)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Evaluation is only allowed for ongoing or completed debates",
      });
    }

    if (!debate.teamsGenerated) {
      return res.status(400).json({
        success: false,
        message: "Debate teams have not been generated",
      });
    }

    const student = await User.findOne({
      _id: studentId,
      role: "student",
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const isParticipant = debate.participants.some(
      (id) => id.toString() === student._id.toString()
    );

    if (!isParticipant) {
      return res.status(400).json({
        success: false,
        message:
          "Student is not a participant of this debate",
      });
    }

    const attendance = await Attendance.findOne({
      debate: debate._id,
    });

    if (!attendance) {
      return res.status(400).json({
        success: false,
        message:
          "Please mark attendance before evaluation",
      });
    }

    const attendanceRecord = attendance.records.find(
      (record) =>
        record.student.toString() ===
        student._id.toString()
    );

    if (
      !attendanceRecord ||
      attendanceRecord.status !== "present"
    ) {
      return res.status(400).json({
        success: false,
        message: "Absent students cannot be evaluated",
      });
    }

    const previousEvaluation = await Evaluation.findOne({
      debate: debate._id,
      student: student._id,
    }).lean();

    const evaluation = await Evaluation.findOneAndUpdate(
      {
        debate: debate._id,
        student: student._id,
      },
      {
        $set: {
          ...result.data,
          team: attendanceRecord.team,
          evaluatedBy: req.user._id,
          evaluatedAt: new Date(),
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    )
      .populate(
        "student",
        "name email studentId isActive"
      )
      .populate("evaluatedBy", "name email");

    const evaluationChanged =
      !previousEvaluation ||
      scoreFields.some(
        (field) => previousEvaluation.scores?.[field] !== result.data.scores[field]
      ) ||
      (previousEvaluation.strengths || "") !== result.data.strengths ||
      (previousEvaluation.improvements || "") !== result.data.improvements ||
      (previousEvaluation.feedback || "") !== result.data.feedback;

    if (evaluationChanged) {
      // Do not expose unpublished scores or feedback.
      await createNotifications({
        recipients: [student._id],
        sender: req.user._id,
        type: "evaluation",
        title: "Evaluation recorded",
        message: `Your evaluation for "${debate.topic}" has been saved. Check your student portal for published results.`,
        debate: debate._id,
      }).catch((error) => {
        console.error("Automatic notification:", error.message);
      });
    }

    res.status(200).json({
      success: true,
      message: "Evaluation saved successfully",
      evaluation,
    });

  } catch (error) {
    console.error(error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "Evaluation was saved simultaneously. Please refresh.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to save evaluation",
    });
  }
};

// ==========================================
// GET VALID EVALUATION HISTORY
// ==========================================

const getValidEvaluations = async (filter = {}) => {
  const evaluations = await Evaluation.find(filter)
    .populate(
      "debate",
      "topic date time duration status"
    )
    .populate(
      "student",
      "name email studentId isActive"
    )
    .populate("evaluatedBy", "name email")
    .sort({ evaluatedAt: -1 });

  const eligibleEvaluations = evaluations.filter(
    (item) =>
      item.debate &&
      item.student &&
      ["ongoing", "completed"].includes(
        item.debate.status
      )
  );

  const debateIds = [
    ...new Set(
      eligibleEvaluations.map(
        (item) => item.debate._id.toString()
      )
    ),
  ];

  const attendance = await Attendance.find({
    debate: { $in: debateIds },
  }).select("debate records");

  const presentByDebate = new Map();

  attendance.forEach((item) => {
    const presentIds = new Set(
      item.records
        .filter(
          (record) => record.status === "present"
        )
        .map(
          (record) => record.student.toString()
        )
    );

    presentByDebate.set(
      item.debate.toString(),
      presentIds
    );
  });

  return eligibleEvaluations.filter((item) => {
    const presentIds = presentByDebate.get(
      item.debate._id.toString()
    );

    return presentIds?.has(
      item.student._id.toString()
    );
  });
};

// ==========================================
// GET ALL EVALUATION HISTORY
// ==========================================

export const getEvaluationHistory = async (req, res) => {
  try {
    const evaluations = await getValidEvaluations();

    res.status(200).json({
      success: true,
      count: evaluations.length,
      evaluations,
      stats: calculateStats(evaluations),
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch evaluation history",
    });
  }
};

// ==========================================
// GET INDIVIDUAL STUDENT PERFORMANCE
// ==========================================

export const getStudentEvaluations = async (req, res) => {
  try {
    const student = await User.findOne({
      _id: req.params.id,
      role: "student",
    }).select("name email studentId isActive");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const evaluations = await getValidEvaluations({
      student: student._id,
    });

    res.status(200).json({
      success: true,
      student,
      evaluations,
      stats: calculateStats(evaluations),
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch student performance",
    });
  }
};