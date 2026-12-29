import mongoose from "mongoose";

import User from "../models/User.js";
import Result from "../models/Result.js";

import {
  calculateAchievements,
} from "../utils/achievementUtils.js";

// ==========================================
// LOAD STUDENT ACHIEVEMENTS
// ==========================================

const loadAchievements = async (student) => {
  const results = await Result.find({
    "rankings.student": student._id,

    publishedAt: {
      $type: "date",
      $lte: new Date(),
    },
  })
    .select({
      _id: 0,
      publishedAt: 1,
      bestSpeakers: 1,

      rankings: {
        $elemMatch: {
          student: student._id,
        },
      },
    })
    .lean();

  const data = calculateAchievements(
    results,
    student._id
  );

  return {
    student: {
      _id: student._id,
      name: student.name,
      studentId: student.studentId,
      isActive: student.isActive,
    },

    ...data,
  };
};

// ==========================================
// STUDENT: GET MY ACHIEVEMENTS
// ==========================================

export const getMyAchievements = async (req, res) => {
  res.set("Cache-Control", "private, no-store");

  try {
    const student = await User.findOne({
      _id: req.user._id,
      role: "student",
      isActive: true,
    })
      .select("name studentId isActive")
      .lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const data = await loadAchievements(student);

    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    console.error("My achievements:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load achievements",
    });
  }
};

// ==========================================
// ADMIN: GET STUDENT ACHIEVEMENTS
// ==========================================

export const getStudentAchievements = async (
  req,
  res
) => {
  res.set("Cache-Control", "private, no-store");

  try {
    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const student = await User.findOne({
      _id: id,
      role: "student",
    })
      .select("name studentId isActive")
      .lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const data = await loadAchievements(student);

    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    console.error("Student achievements:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load student achievements",
    });
  }
};