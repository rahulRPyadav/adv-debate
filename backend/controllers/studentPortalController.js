import bcrypt from "bcryptjs";

import User from "../models/User.js";
import Debate from "../models/Debate.js";
import Attendance from "../models/Attendance.js";
import Evaluation from "../models/Evaluation.js";
import Result from "../models/Result.js";

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const round = (value) =>
  Number(value.toFixed(2));

const average = (values) =>
  values.length
    ? round(
        values.reduce((sum, value) => sum + value, 0) /
          values.length
      )
    : null;

const sameId = (a, b) =>
  String(a?._id ?? a) === String(b?._id ?? b);

const skills = [
  { key: "communication", name: "Communication" },
  { key: "confidence", name: "Confidence" },
  { key: "topicKnowledge", name: "Topic Knowledge" },
  { key: "logicalReasoning", name: "Logical Reasoning" },
  { key: "listeningRebuttal", name: "Listening & Rebuttal" },
];

// ==========================================
// GET STUDENT DEBATES
// ==========================================

const fetchStudentDebates = async (studentId) => {
  const debates = await Debate.find({
    participants: studentId,
  })
    .select(
      "topic description date time duration status teamA teamB teamsGenerated participants"
    )
    .populate("teamA", "name studentId")
    .populate("teamB", "name studentId")
    .sort({ date: -1, time: -1, _id: -1 })
    .lean();

  return debates.map((debate) => {
    let myTeam = null;

    if (debate.teamsGenerated) {
      if (
        debate.teamA.some((student) =>
          sameId(student, studentId)
        )
      ) {
        myTeam = "A";
      } else if (
        debate.teamB.some((student) =>
          sameId(student, studentId)
        )
      ) {
        myTeam = "B";
      }
    }

    return {
      _id: debate._id,
      topic: debate.topic,
      description: debate.description,
      date: debate.date,
      time: debate.time,
      duration: debate.duration,
      status: debate.status,
      totalParticipants: debate.participants.length,
      teamsGenerated: debate.teamsGenerated,
      myTeam,

      assignedSide:
        myTeam === "A"
          ? "For the Topic"
          : myTeam === "B"
          ? "Against the Topic"
          : null,

      teammates:
        myTeam === "A"
          ? debate.teamA
          : myTeam === "B"
          ? debate.teamB
          : [],
    };
  });
};

// ==========================================
// STUDENT ATTENDANCE
// ==========================================

const fetchStudentAttendance = async (studentId) => {
  const records = await Attendance.find({
    "records.student": studentId,
  })
    .populate("debate", "topic date time status")
    .sort({ markedAt: -1 })
    .lean();

  const history = records
    .filter(
      (item) =>
        item.debate &&
        ["ongoing", "completed"].includes(
          item.debate.status
        )
    )
    .map((item) => {
      const record = item.records.find((record) =>
        sameId(record.student, studentId)
      );

      return {
        attendanceId: item._id,
        debate: item.debate,
        team: record.team,
        status: record.status,
        markedAt: item.markedAt,
      };
    });

  const present = history.filter(
    (item) => item.status === "present"
  ).length;

  const absent = history.filter(
    (item) => item.status === "absent"
  ).length;

  const total = present + absent;

  return {
    stats: {
      total,
      present,
      absent,
      attendanceRate:
        total > 0
          ? round((present / total) * 100)
          : null,
    },
    history,
  };
};

// ==========================================
// STUDENT PUBLISHED RESULTS
// ==========================================

const fetchStudentResults = async (studentId) => {
  const results = await Result.find({
    "rankings.student": studentId,
    publishedAt: { $type: "date" },
  })
    .sort({ debateDate: -1, publishedAt: -1 })
    .lean();

  return results.map((result) => {
    const ranking = result.rankings.find((item) =>
      sameId(item.student, studentId)
    );

    return {
      _id: result._id,
      debateId: result.debate,
      topic: result.topic,
      date: result.debateDate,
      winner: result.winner,
      myTeam: ranking.team,
      totalScore: ranking.totalScore,
      grade: ranking.grade,
      rank: ranking.rank,

      outcome:
        result.winner === "draw"
          ? "Draw"
          : result.winner === ranking.team
          ? "Won"
          : "Lost",

      teamA: {
        averageScore: result.teamA?.averageScore,
        totalStudents: result.teamA?.totalStudents,
      },

      teamB: {
        averageScore: result.teamB?.averageScore,
        totalStudents: result.teamB?.totalStudents,
      },

      publishedAt: result.publishedAt,
    };
  });
};

// ==========================================
// STUDENT PERFORMANCE
// ==========================================

const fetchStudentPerformance = async (studentId) => {
  const results = await fetchStudentResults(studentId);

  const debateIds = results.map(
    (result) => result.debateId
  );

  const evaluations = await Evaluation.find({
    student: studentId,
    debate: { $in: debateIds },
  })
    .select(
      "debate scores totalScore feedback strengths improvements"
    )
    .lean();

  const evaluationMap = new Map(
    evaluations.map((item) => [
      String(item.debate),
      item,
    ])
  );

  const history = results
    .map((result) => {
      const evaluation = evaluationMap.get(
        String(result.debateId)
      );

      return {
        ...result,
        scores: evaluation?.scores || null,
        feedback: evaluation?.feedback || "",
        strengths: evaluation?.strengths || "",
        improvements: evaluation?.improvements || "",
      };
    })
    .sort(
      (a, b) =>
        String(a.date).localeCompare(String(b.date)) ||
        new Date(a.publishedAt) - new Date(b.publishedAt) ||
        String(a.debateId).localeCompare(String(b.debateId))
    );

  const scores = history
    .map((item) => item.totalScore)
    .filter(Number.isFinite);

  const firstScore = scores[0] ?? null;

  const latestScore =
    scores[scores.length - 1] ?? null;

  const skillAnalysis = skills.map((skill) => {
    const values = history
      .map((item) => item.scores?.[skill.key])
      .filter(Number.isFinite);

    const averageScore = average(values);

    return {
      key: skill.key,
      name: skill.name,
      averageScore,
      maxScore: 20,
      percentage:
        averageScore === null
          ? null
          : round(averageScore * 5),
    };
  });

  return {
    stats: {
      evaluatedDebates: scores.length,
      averageScore: average(scores),

      highestScore:
        scores.length > 0
          ? Math.max(...scores)
          : null,

      lowestScore:
        scores.length > 0
          ? Math.min(...scores)
          : null,

      firstScore,
      latestScore,

      improvement:
        scores.length >= 2
          ? round(latestScore - firstScore)
          : null,

      won: results.filter(
        (item) => item.outcome === "Won"
      ).length,

      lost: results.filter(
        (item) => item.outcome === "Lost"
      ).length,

      draws: results.filter(
        (item) => item.outcome === "Draw"
      ).length,
    },

    skillAnalysis,
    history,
  };
};

// ==========================================
// GET STUDENT DASHBOARD
// ==========================================

export const getDashboard = async (req, res) => {
  try {
    const studentId = req.user._id;

    const [debates, attendance, performance] =
      await Promise.all([
        fetchStudentDebates(studentId),
        fetchStudentAttendance(studentId),
        fetchStudentPerformance(studentId),
      ]);

    const upcomingDebates = debates
      .filter((item) => item.status === "upcoming")
      .sort((a, b) =>
        `${a.date} ${a.time}`.localeCompare(
          `${b.date} ${b.time}`
        )
      );

    const ongoingDebates = debates.filter(
      (item) => item.status === "ongoing"
    );

    const completedDebates = debates.filter(
      (item) => item.status === "completed"
    );

    const latestFeedback = [
      ...performance.history,
    ]
      .reverse()
      .find((item) => item.feedback);

    res.status(200).json({
      success: true,

      student: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        studentId: req.user.studentId,
        profileImage: req.user.profileImage,
      },

      overview: {
        totalDebates: debates.length,
        upcomingDebates: upcomingDebates.length,
        ongoingDebates: ongoingDebates.length,
        completedDebates: completedDebates.length,

        cancelledDebates: debates.filter(
          (item) => item.status === "cancelled"
        ).length,

        averageScore: performance.stats.averageScore,
        highestScore: performance.stats.highestScore,
        attendanceRate: attendance.stats.attendanceRate,
        evaluatedDebates: performance.stats.evaluatedDebates,
        improvement: performance.stats.improvement,
        won: performance.stats.won,
        lost: performance.stats.lost,
        draws: performance.stats.draws,
      },

      upcomingDebate: upcomingDebates[0] || null,

      ongoingDebates,

      recentDebates: debates.slice(0, 5),

      attendance: attendance.stats,

      skillAnalysis: performance.skillAnalysis,

      performanceTrend: performance.history.map(
        (item) => ({
          debateId: item.debateId,
          topic: item.topic,
          date: item.date,
          totalScore: item.totalScore,
        })
      ),

      latestFeedback: latestFeedback || null,
    });

  } catch (error) {
    console.error("Student dashboard:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load student dashboard",
    });
  }
};

// ==========================================
// GET MY DEBATES
// ==========================================

export const getMyDebates = async (req, res) => {
  try {
    const debates = await fetchStudentDebates(
      req.user._id
    );

    res.status(200).json({
      success: true,
      count: debates.length,
      debates,
    });

  } catch (error) {
    console.error("Student debates:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load debates",
    });
  }
};

// ==========================================
// GET SINGLE DEBATE
// ==========================================

export const getMyDebate = async (req, res) => {
  try {
    const debates = await fetchStudentDebates(
      req.user._id
    );

    const debate = debates.find((item) =>
      sameId(item._id, req.params.id)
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
    console.error("Student debate:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load debate details",
    });
  }
};

// ==========================================
// GET MY ATTENDANCE
// ==========================================

export const getMyAttendance = async (req, res) => {
  try {
    const attendance = await fetchStudentAttendance(
      req.user._id
    );

    res.status(200).json({
      success: true,
      ...attendance,
    });

  } catch (error) {
    console.error("Student attendance:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load attendance",
    });
  }
};

// ==========================================
// GET MY PERFORMANCE
// ==========================================

export const getMyPerformance = async (req, res) => {
  try {
    const performance = await fetchStudentPerformance(
      req.user._id
    );

    res.status(200).json({
      success: true,
      ...performance,
    });

  } catch (error) {
    console.error("Student performance:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load performance",
    });
  }
};

// ==========================================
// GET MY RESULTS
// ==========================================

export const getMyResults = async (req, res) => {
  try {
    const results = await fetchStudentResults(
      req.user._id
    );

    res.status(200).json({
      success: true,
      count: results.length,
      results,
    });

  } catch (error) {
    console.error("Student results:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load results",
    });
  }
};

// ==========================================
// GET MY FEEDBACK
// ==========================================

export const getMyFeedback = async (req, res) => {
  try {
    const performance = await fetchStudentPerformance(
      req.user._id
    );

    const feedback = performance.history
      .filter(
        (item) =>
          item.feedback ||
          item.strengths ||
          item.improvements
      )
      .reverse();

    res.status(200).json({
      success: true,
      count: feedback.length,
      feedback,
    });

  } catch (error) {
    console.error("Student feedback:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load feedback",
    });
  }
};

// ==========================================
// GET STUDENT LEADERBOARD
// ==========================================

export const getLeaderboard = async (req, res) => {
  try {
    const results = await Result.find({
      publishedAt: { $type: "date" },
    })
      .select("rankings")
      .lean();

    const students = new Map();

    for (const result of results) {
      for (const ranking of result.rankings) {
        if (!Number.isFinite(ranking.totalScore)) {
          continue;
        }

        const id = String(ranking.student);

        if (!students.has(id)) {
          students.set(id, {
            student: id,
            name: ranking.name,
            scores: [],
          });
        }

        students.get(id).scores.push(
          ranking.totalScore
        );
      }
    }

    const leaderboard = Array.from(students.values())
      .map((student) => ({
        student: student.student,
        name: student.name,
        totalDebates: student.scores.length,
        averageScore: average(student.scores),
        highestScore: Math.max(...student.scores),
      }))
      .sort(
        (a, b) =>
          b.averageScore - a.averageScore ||
          b.totalDebates - a.totalDebates ||
          a.name.localeCompare(b.name)
      )
      .map((student, index) => ({
        ...student,
        rank: index + 1,
        isMe: sameId(student.student, req.user._id),
      }));

    const myRank = leaderboard.find(
      (student) => student.isMe
    );

    const publicLeaderboard = leaderboard.map(
  ({ student, ...item }) => ({
    ...item,
    profilePhotoId: String(student),
  })
);

    res.status(200).json({
      success: true,
      count: leaderboard.length,
      myRank: myRank?.rank ?? null,
      leaderboard: publicLeaderboard,
    });

  } catch (error) {
    console.error("Student leaderboard:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load leaderboard",
    });
  }
};

// ==========================================
// GET MY PROFILE
// ==========================================

export const getMyProfile = async (req, res) => {
  try {
    const student = await User.findOne({
      _id: req.user._id,
      role: "student",
    }).select(
      "name email studentId role profileImage isActive createdAt"
    );

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    res.status(200).json({
      success: true,
      student,
    });

  } catch (error) {
    console.error("Student profile:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load profile",
    });
  }
};

// ==========================================
// CHANGE PASSWORD
// ==========================================

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Current and new passwords are required",
      });
    }

    if (
      newPassword.length < 12 ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Password must have at least 12 characters and at most 72 UTF-8 bytes",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message:
          "New password must be different from current password",
      });
    }

    const student = await User.findOne({
      _id: req.user._id,
      role: "student",
      isActive: true,
    }).select("+password");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      student.password
    );

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Existing User model hashes the password on save
    student.password = newPassword;

    await student.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });

  } catch (error) {
    console.error("Change password:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to change password",
    });
  }
};