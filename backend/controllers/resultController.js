import Result from "../models/Result.js";
import Debate from "../models/Debate.js";
import Attendance from "../models/Attendance.js";
import Evaluation from "../models/Evaluation.js";
import { createNotifications } from "../utils/createNotification.js";

// ==========================================
// ROUND SCORE
// ==========================================

const roundScore = (score) =>
  Number(score.toFixed(2));

// ==========================================
// CALCULATE TEAM STATISTICS
// ==========================================

const calculateTeamStats = (students) => {
  const totalScore = students.reduce(
    (sum, student) => sum + student.totalScore,
    0
  );

  return {
    totalStudents: students.length,

    totalScore,

    averageScore:
      students.length > 0
        ? roundScore(totalScore / students.length)
        : 0,
  };
};

// ==========================================
// CALCULATE DEBATE RESULT
// ==========================================

const calculateResult = async (debateId) => {
  const debate = await Debate.findById(debateId);

  if (!debate) {
    return {
      status: 404,
      error: "Debate not found",
    };
  }

  if (debate.status !== "completed") {
    return {
      status: 400,
      error: "Complete the debate before generating results",
    };
  }

  if (!debate.teamsGenerated) {
    return {
      status: 400,
      error: "Debate teams have not been generated",
    };
  }

  // Fetch attendance
  const attendance = await Attendance.findOne({
    debate: debateId,
  });

  if (!attendance) {
    return {
      status: 400,
      error: "Please save attendance first",
    };
  }

  const participantIds = debate.participants.map(
    (id) => id.toString()
  );

  const participantSet = new Set(participantIds);

  const attendanceIds = attendance.records.map(
    (record) => record.student.toString()
  );

  const attendanceSet = new Set(attendanceIds);

  // Validate complete attendance
  if (
    attendanceIds.length !== participantIds.length ||
    attendanceSet.size !== attendanceIds.length ||
    attendanceIds.some(
      (id) => !participantSet.has(id)
    ) ||
    attendance.records.some(
      (record) =>
        !["present", "absent"].includes(record.status)
    )
  ) {
    return {
      status: 400,
      error: "Attendance records are incomplete or invalid",
    };
  }

  const presentStudents = attendance.records.filter(
    (record) => record.status === "present"
  );

  if (presentStudents.length === 0) {
    return {
      status: 400,
      error: "No present students found",
    };
  }

  const presentIds = presentStudents.map(
    (record) => record.student.toString()
  );

  // Fetch evaluations of present students
  const evaluations = await Evaluation.find({
    debate: debateId,
    student: {
      $in: presentIds,
    },
  }).populate(
    "student",
    "name studentId"
  );

  const evaluationMap = new Map();

  evaluations.forEach((evaluation) => {
    if (evaluation.student) {
      evaluationMap.set(
        evaluation.student._id.toString(),
        evaluation
      );
    }
  });

  const pendingStudents = presentStudents.filter(
    (record) =>
      !evaluationMap.has(record.student.toString())
  );

  if (pendingStudents.length > 0) {
    return {
      status: 400,
      error: `${pendingStudents.length} student evaluation(s) are pending`,
    };
  }

  const teamAIds = new Set(
    debate.teamA.map((id) => id.toString())
  );

  const teamBIds = new Set(
    debate.teamB.map((id) => id.toString())
  );

  const rankings = [];

  // Prepare individual results
  for (const record of presentStudents) {
    const studentId = record.student.toString();

    const evaluation = evaluationMap.get(studentId);

    const inTeamA = teamAIds.has(studentId);
    const inTeamB = teamBIds.has(studentId);

    if (inTeamA === inTeamB) {
      return {
        status: 400,
        error: "Invalid student team assignment",
      };
    }

    const team = inTeamA ? "A" : "B";

    if (
      evaluation.team !== team ||
      record.team !== team
    ) {
      return {
        status: 400,
        error: "Team records are inconsistent",
      };
    }

    rankings.push({
      student: evaluation.student._id,
      name: evaluation.student.name,
      studentId: evaluation.student.studentId,
      team,
      totalScore: evaluation.totalScore,
      grade: evaluation.grade,
    });
  }

  // Sort students by highest score
  rankings.sort(
    (a, b) =>
      b.totalScore - a.totalScore ||
      a.name.localeCompare(b.name)
  );

  // Shared ranking for equal scores
  rankings.forEach((student, index) => {
    if (
      index > 0 &&
      student.totalScore ===
        rankings[index - 1].totalScore
    ) {
      student.rank = rankings[index - 1].rank;
    } else {
      student.rank = index + 1;
    }
  });

  const teamAStudents = rankings.filter(
    (student) => student.team === "A"
  );

  const teamBStudents = rankings.filter(
    (student) => student.team === "B"
  );

  if (
    teamAStudents.length === 0 ||
    teamBStudents.length === 0
  ) {
    return {
      status: 400,
      error: "Both teams must have at least one present student",
    };
  }

  const teamA = calculateTeamStats(teamAStudents);

  const teamB = calculateTeamStats(teamBStudents);

  // Compare exact averages without rounding
  const comparison =
    teamA.totalScore * teamB.totalStudents -
    teamB.totalScore * teamA.totalStudents;

  let winner = "draw";

  if (comparison > 0) {
    winner = "A";
  } else if (comparison < 0) {
    winner = "B";
  }

  // Multiple best speakers allowed
  const bestSpeakers = rankings
    .filter((student) => student.rank === 1)
    .map((student) => student.student);

  return {
    data: {
      debate: debate._id,
      topic: debate.topic,
      debateDate: debate.date,

      teamA,
      teamB,
      winner,
      bestSpeakers,
      rankings,

      totalParticipants: participantIds.length,

      totalPresent: presentStudents.length,

      totalAbsent:
        participantIds.length -
        presentStudents.length,
    },
  };
};

// ==========================================
// PREVIEW DEBATE RESULT
// ==========================================

export const previewResult = async (req, res) => {
  try {
    const existingResult = await Result.findOne({
      debate: req.params.id,
    }).populate(
      "publishedBy",
      "name email"
    );

    // Return published snapshot if available
    if (existingResult) {
      return res.status(200).json({
        success: true,
        published: true,
        result: existingResult,
      });
    }

    const result = await calculateResult(
      req.params.id
    );

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error,
      });
    }

    res.status(200).json({
      success: true,
      published: false,
      result: result.data,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to generate result preview",
    });
  }
};

// ==========================================
// PUBLISH DEBATE RESULT
// ==========================================

export const publishResult = async (req, res) => {
  try {
    const existingResult = await Result.findOne({
      debate: req.params.id,
    });

    if (existingResult) {
      return res.status(409).json({
        success: false,
        message: "Result has already been published",
      });
    }

    // Recalculate on server before publishing
    const result = await calculateResult(
      req.params.id
    );

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error,
      });
    }

    const publishedResult = await Result.create({
      ...result.data,
      publishedBy: req.user._id,
      publishedAt: new Date(),
    });

    await createNotifications({
      recipients: result.data.rankings.map((ranking) => ranking.student),
      sender: req.user._id,
      type: "result",
      title: "Debate results published",
      message: `Results for "${result.data.topic}" are now published. Check your student portal to view your performance and ranking.`,
      debate: publishedResult.debate,
    }).catch((error) => {
      console.error("Automatic notification:", error.message);
    });

    res.status(201).json({
      success: true,
      message: "Result published successfully",
      published: true,
      result: publishedResult,
    });

  } catch (error) {
    console.error(error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Result has already been published",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to publish result",
    });
  }
};

// ==========================================
// GET ALL PUBLISHED RESULTS
// ==========================================

export const getResults = async (req, res) => {
  try {
    const results = await Result.find()
      .populate(
        "publishedBy",
        "name email"
      )
      .sort({
        publishedAt: -1,
      });

    res.status(200).json({
      success: true,
      count: results.length,
      results,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch results",
    });
  }
};

// ==========================================
// GET SINGLE PUBLISHED RESULT
// ==========================================

export const getResult = async (req, res) => {
  try {
    const result = await Result.findOne({
      debate: req.params.id,
    }).populate(
      "publishedBy",
      "name email"
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Published result not found",
      });
    }

    res.status(200).json({
      success: true,
      result,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch result",
    });
  }
};

// ==========================================
// GET OVERALL LEADERBOARD
// ==========================================

export const getLeaderboard = async (req, res) => {
  try {
    const results = await Result.find()
      .sort({ publishedAt: 1 })
      .lean();

    const studentMap = new Map();

    for (const result of results) {
      for (const ranking of result.rankings) {
        const id = ranking.student.toString();

        if (!studentMap.has(id)) {
          studentMap.set(id, {
            student: ranking.student,
            name: ranking.name,
            studentId: ranking.studentId,

            totalDebates: 0,
            totalScore: 0,
            averageScore: 0,
            highestScore: 0,

            wins: 0,
            losses: 0,
            draws: 0,
            bestSpeakerAwards: 0,
          });
        }

        const student = studentMap.get(id);

        // Use latest published name
        student.name = ranking.name;

        student.studentId = ranking.studentId;

        student.totalDebates += 1;

        student.totalScore += ranking.totalScore;

        student.highestScore = Math.max(
          student.highestScore,
          ranking.totalScore
        );

        if (result.winner === "draw") {
          student.draws += 1;
        } else if (result.winner === ranking.team) {
          student.wins += 1;
        } else {
          student.losses += 1;
        }

        if (ranking.rank === 1) {
          student.bestSpeakerAwards += 1;
        }
      }
    }

    const leaderboard = Array.from(
      studentMap.values()
    ).map((student) => ({
      ...student,

      averageScore: roundScore(
        student.totalScore / student.totalDebates
      ),

      winRate: roundScore(
        (student.wins / student.totalDebates) * 100
      ),
    }));

    // Rank by exact average score
    leaderboard.sort((a, b) => {
      const comparison =
        b.totalScore * a.totalDebates -
        a.totalScore * b.totalDebates;

      return (
        comparison ||
        b.totalDebates - a.totalDebates ||
        a.name.localeCompare(b.name)
      );
    });

    // Assign shared ranks
    leaderboard.forEach((student, index) => {
      const previous = leaderboard[index - 1];

      const equalAverage =
        previous &&
        student.totalScore * previous.totalDebates ===
          previous.totalScore * student.totalDebates;

      student.rank = equalAverage
        ? previous.rank
        : index + 1;
    });

    res.status(200).json({
      success: true,
      count: leaderboard.length,
      totalPublishedDebates: results.length,
      leaderboard,
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch leaderboard",
    });
  }
};