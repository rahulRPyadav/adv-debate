import mongoose from "mongoose";

import Attendance from "../models/Attendance.js";
import Debate from "../models/Debate.js";
import User from "../models/User.js";
import { createNotifications } from "../utils/createNotification.js";

// ==========================================
// CALCULATE ATTENDANCE STATISTICS
// ==========================================

const calculateStats = (records = []) => {
  const total = records.length;

  const present = records.filter(
    (record) => record.status === "present"
  ).length;

  const absent = records.filter(
    (record) => record.status === "absent"
  ).length;

  const percentage =
    total > 0
      ? Number(((present / total) * 100).toFixed(2))
      : null;

  return {
    total,
    present,
    absent,
    percentage,
  };
};

// ==========================================
// GET ATTENDANCE BY DEBATE
// ==========================================

export const getDebateAttendance = async (req, res) => {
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
    })
      .populate(
        "records.student",
        "name email studentId isActive"
      )
      .populate("markedBy", "name email");

    const stats = attendance
      ? calculateStats(attendance.records)
      : {
          total: debate.participants.length,
          present: 0,
          absent: 0,
          unmarked: debate.participants.length,
          percentage: null,
        };

    res.status(200).json({
      success: true,
      debate,
      attendance,
      stats,
      isMarked: Boolean(attendance),
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch attendance",
    });
  }
};

// ==========================================
// SAVE OR UPDATE ATTENDANCE
// ==========================================

export const saveAttendance = async (req, res) => {
  try {
    const { records } = req.body;

    if (!Array.isArray(records) || !records.length) {
      return res.status(400).json({
        success: false,
        message: "Attendance records are required",
      });
    }

    const debate = await Debate.findById(req.params.id);

    if (!debate) {
      return res.status(404).json({
        success: false,
        message: "Debate not found",
      });
    }

    // Attendance is allowed after debate starts
    if (
      !["ongoing", "completed"].includes(debate.status)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Attendance can only be marked for ongoing or completed debates",
      });
    }

    if (!debate.teamsGenerated) {
      return res.status(400).json({
        success: false,
        message: "Teams have not been generated",
      });
    }

    // Validate every attendance record
    const invalidRecord = records.some(
      (record) =>
        !record ||
        typeof record.student !== "string" ||
        !mongoose.isObjectIdOrHexString(record.student) ||
        !["present", "absent"].includes(record.status)
    );

    if (invalidRecord) {
      return res.status(400).json({
        success: false,
        message: "Invalid attendance record",
      });
    }

    const participantIds = debate.participants.map(
      (id) => id.toString()
    );

    const submittedIds = records.map(
      (record) => record.student.toLowerCase()
    );

    const uniqueIds = new Set(submittedIds);

    // Prevent duplicate attendance
    if (uniqueIds.size !== submittedIds.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate student attendance is not allowed",
      });
    }

    // Every participant must have attendance
    if (
      submittedIds.length !== participantIds.length ||
      participantIds.some((id) => !uniqueIds.has(id))
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Attendance must be marked for every participant",
      });
    }

    // Get team information from database
    const teamAIds = new Set(
      debate.teamA.map((id) => id.toString())
    );

    const teamBIds = new Set(
      debate.teamB.map((id) => id.toString())
    );

    // Validate team assignments
    const invalidTeam = participantIds.some(
      (id) =>
        teamAIds.has(id) === teamBIds.has(id)
    );

    if (invalidTeam) {
      return res.status(400).json({
        success: false,
        message: "Invalid debate team assignments",
      });
    }

    // Prepare final attendance records
    const attendanceRecords = records.map((record) => {
      const studentId = record.student.toLowerCase();

      return {
        student: studentId,
        team: teamAIds.has(studentId) ? "A" : "B",
        status: record.status,
      };
    });

    // Capture previous statuses to avoid alerts on unchanged saves.
    const previousAttendance = await Attendance.findOne({
      debate: debate._id,
    }).lean();
    const previousStatuses = new Map(
      (previousAttendance?.records || []).map((record) => [
        record.student.toString(),
        record.status,
      ])
    );

    // Create or update attendance
    const attendance = await Attendance.findOneAndUpdate(
      {
        debate: debate._id,
      },
      {
        $set: {
          records: attendanceRecords,
          markedBy: req.user._id,
          markedAt: new Date(),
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
        "records.student",
        "name email studentId isActive"
      )
      .populate("markedBy", "name email");

    // Notify only students whose attendance was newly marked or changed.
    const changedRecords = attendanceRecords.filter(
      (record) => previousStatuses.get(record.student) !== record.status
    );

    for (const status of ["present", "absent"]) {
      const recipients = changedRecords
        .filter((record) => record.status === status)
        .map((record) => record.student);

      if (recipients.length) {
        await createNotifications({
          recipients: recipients,
          sender: req.user._id,
          type: "attendance",
          title: "Attendance updated",
          message: `Your attendance for "${debate.topic}" has been marked as ${status}.`,
          debate: debate._id,
        }).catch((error) => {
          console.error("Automatic notification:", error.message);
        });
      }
    }

    res.status(200).json({
      success: true,
      message: "Attendance saved successfully",
      attendance,
      stats: calculateStats(attendance.records),
    });

  } catch (error) {
    console.error(error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "Attendance was updated simultaneously. Please refresh.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to save attendance",
    });
  }
};

// ==========================================
// GET ALL ATTENDANCE HISTORY
// ==========================================

export const getAttendanceHistory = async (req, res) => {
  try {
    const attendance = await Attendance.find()
      .populate(
        "debate",
        "topic date time duration status"
      )
      .populate(
        "records.student",
        "name email studentId"
      )
      .populate("markedBy", "name email")
      .sort({ markedAt: -1 });

    const history = attendance.map((item) => ({
      ...item.toObject(),
      stats: calculateStats(item.records),
    }));

    res.status(200).json({
      success: true,
      count: history.length,
      history,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch attendance history",
    });
  }
};

// ==========================================
// GET INDIVIDUAL STUDENT ATTENDANCE
// ==========================================

export const getStudentAttendance = async (req, res) => {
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

    const attendance = await Attendance.find({
      "records.student": student._id,
    })
      .populate(
        "debate",
        "topic date time duration status"
      )
      .sort({ markedAt: -1 });

    const history = attendance
      .filter(
        (item) =>
          item.debate &&
          ["ongoing", "completed"].includes(
            item.debate.status
          )
      )
      .map((item) => {
        const record = item.records.find(
          (record) =>
            record.student.toString() ===
            student._id.toString()
        );

        return {
          attendanceId: item._id,
          debate: item.debate,
          team: record.team,
          status: record.status,
          markedAt: item.markedAt,
        };
      });

    const stats = calculateStats(history);

    res.status(200).json({
      success: true,
      student,
      stats,
      history,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch student attendance",
    });
  }
};