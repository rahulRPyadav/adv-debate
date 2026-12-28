import User from "../models/User.js";
import Debate from "../models/Debate.js";
import Attendance from "../models/Attendance.js";
import Evaluation from "../models/Evaluation.js";
import Result from "../models/Result.js";

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const round = (value) => Number(value.toFixed(2));

const getDateKey = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

// ==========================================
// ADMIN DASHBOARD
// ==========================================

export const getAdminDashboard = async (req, res) => {
  try {
    const today = getDateKey();

    const [
      totalStudents,
      activeStudents,
      debates,
      attendance,
      evaluations,
      results,
    ] = await Promise.all([
      User.countDocuments({ role: "student" }),

      User.countDocuments({
        role: "student",
        isActive: true,
      }),

      Debate.find()
        .select(
          "topic date time duration status participants teamsGenerated"
        )
        .sort({ date: -1, time: -1 })
        .lean(),

      Attendance.find()
        .select("debate records")
        .lean(),

      Evaluation.find()
        .select("debate student totalScore")
        .lean(),

      Result.find()
        .select("debate rankings winner")
        .lean(),
    ]);

    // ==========================================
    // DEBATE STATISTICS
    // ==========================================

    const upcomingDebates = debates.filter(
      (item) => item.status === "upcoming"
    );

    const ongoingDebates = debates.filter(
      (item) => item.status === "ongoing"
    );

    const completedDebates = debates.filter(
      (item) => item.status === "completed"
    );

    const cancelledDebates = debates.filter(
      (item) => item.status === "cancelled"
    );

    const todayDebates = debates
      .filter(
        (item) =>
          item.date === today &&
          item.status !== "cancelled"
      )
      .sort((a, b) => a.time.localeCompare(b.time));

    // ==========================================
    // ATTENDANCE STATISTICS
    // ==========================================

    const validDebateIds = new Set(
      debates
        .filter((item) =>
          ["ongoing", "completed"].includes(item.status)
        )
        .map((item) => String(item._id))
    );

    const validAttendance = attendance.filter(
      (item) => validDebateIds.has(String(item.debate))
    );

    const attendanceRecords = validAttendance.flatMap(
      (item) => item.records
    );

    const totalPresent = attendanceRecords.filter(
      (item) => item.status === "present"
    ).length;

    const totalAbsent = attendanceRecords.filter(
      (item) => item.status === "absent"
    ).length;

    const totalMarked = totalPresent + totalAbsent;

    const attendanceRate =
      totalMarked > 0
        ? round((totalPresent / totalMarked) * 100)
        : null;

    // ==========================================
    // PUBLISHED SCORE STATISTICS
    // ==========================================

    const publishedScores = results
      .flatMap((item) => item.rankings)
      .map((item) => item.totalScore)
      .filter(Number.isFinite);

    const averageScore = publishedScores.length
      ? round(
          publishedScores.reduce(
            (sum, score) => sum + score,
            0
          ) / publishedScores.length
        )
      : null;

    // ==========================================
    // LOOKUP MAPS
    // ==========================================

    const attendanceMap = new Map(
      validAttendance.map((item) => [
        String(item.debate),
        item,
      ])
    );

    const evaluationMap = new Map();

    for (const evaluation of evaluations) {
      const debateId = String(evaluation.debate);

      if (!evaluationMap.has(debateId)) {
        evaluationMap.set(debateId, new Set());
      }

      evaluationMap
        .get(debateId)
        .add(String(evaluation.student));
    }

    const publishedDebateIds = new Set(
      results.map((item) => String(item.debate))
    );

    // ==========================================
    // PENDING TASKS
    // ==========================================

    const pendingTeams = upcomingDebates.filter(
      (item) => !item.teamsGenerated
    ).length;

    const eligibleDebates = debates.filter(
      (item) =>
        ["ongoing", "completed"].includes(item.status) &&
        item.teamsGenerated
    );

    let pendingAttendance = 0;
    let pendingEvaluations = 0;
    let pendingResults = 0;

    for (const debate of eligibleDebates) {
      const debateId = String(debate._id);

      const attendanceRecord =
        attendanceMap.get(debateId);

      if (!attendanceRecord) {
        pendingAttendance++;
        continue;
      }

      const presentRecords =
        attendanceRecord.records.filter(
          (item) => item.status === "present"
        );

      const evaluatedStudents =
        evaluationMap.get(debateId) || new Set();

      const missingEvaluations = presentRecords.filter(
        (item) =>
          !evaluatedStudents.has(String(item.student))
      ).length;

      pendingEvaluations += missingEvaluations;

      const presentTeamA = presentRecords.some(
        (item) => item.team === "A"
      );

      const presentTeamB = presentRecords.some(
        (item) => item.team === "B"
      );

      if (
        debate.status === "completed" &&
        missingEvaluations === 0 &&
        presentTeamA &&
        presentTeamB &&
        !publishedDebateIds.has(debateId)
      ) {
        pendingResults++;
      }
    }

    // ==========================================
    // LAST 7 DAYS ACTIVITY
    // ==========================================

    const weeklyActivity = [];

    const baseDate = new Date(`${today}T12:00:00Z`);

    for (let i = 6; i >= 0; i--) {
      const date = new Date(baseDate);

      date.setUTCDate(date.getUTCDate() - i);

      const dateKey = date.toISOString().slice(0, 10);

      const dayDebates = debates.filter(
        (item) => item.date === dateKey
      );

      weeklyActivity.push({
        date: dateKey,

        label: date.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          timeZone: "UTC",
        }),

        completed: dayDebates.filter(
          (item) => item.status === "completed"
        ).length,

        scheduled: dayDebates.filter(
          (item) => item.status !== "cancelled"
        ).length,
      });
    }

    // ==========================================
    // FORMAT DEBATE DATA
    // ==========================================

    const formatDebate = (debate) => ({
      _id: debate._id,
      topic: debate.topic,
      date: debate.date,
      time: debate.time,
      duration: debate.duration,
      status: debate.status,
      totalParticipants: debate.participants.length,
      teamsGenerated: debate.teamsGenerated,
    });

    // ==========================================
    // RESPONSE
    // ==========================================

    res.status(200).json({
      success: true,

      date: today,

      overview: {
        totalStudents,
        activeStudents,
        inactiveStudents: totalStudents - activeStudents,

        totalDebates: debates.length,
        upcomingDebates: upcomingDebates.length,
        ongoingDebates: ongoingDebates.length,
        completedDebates: completedDebates.length,
        cancelledDebates: cancelledDebates.length,

        todayDebates: todayDebates.length,

        todayUpcoming: todayDebates.filter(
          (item) => item.status === "upcoming"
        ).length,

        todayOngoing: todayDebates.filter(
          (item) => item.status === "ongoing"
        ).length,

        averageScore,
        attendanceRate,
        publishedResults: results.length,
        totalPublishedScores: publishedScores.length,
      },

      attendance: {
        totalMarked,
        totalPresent,
        totalAbsent,
        attendanceRate,
      },

      pendingTasks: {
        pendingTeams,
        pendingAttendance,
        pendingEvaluations,
        pendingResults,
      },

      weeklyActivity,

      todaySchedule: todayDebates.map(formatDebate),

      recentDebates: debates.slice(0, 5).map(formatDebate),
    });
  } catch (error) {
    console.error("Admin dashboard:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load admin dashboard",
    });
  }
};