import User from "../models/User.js";
import Debate from "../models/Debate.js";
import Attendance from "../models/Attendance.js";
import Evaluation from "../models/Evaluation.js";

const skills = [
  {
    key: "communication",
    name: "Communication",
  },
  {
    key: "confidence",
    name: "Confidence",
  },
  {
    key: "topicKnowledge",
    name: "Topic Knowledge",
  },
  {
    key: "logicalReasoning",
    name: "Logical Reasoning",
  },
  {
    key: "listeningRebuttal",
    name: "Listening & Rebuttal",
  },
];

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

const getLocalDate = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

// ==========================================
// PERIOD FILTER
// ==========================================

const getPeriodFilter = (period = "6") => {
  if (!["1", "3", "6", "12", "all"].includes(period)) {
    return {
      error: "Invalid analytics period",
    };
  }

  const today = getLocalDate();

  if (period === "all") {
    return {
      dateFilter: {
        $lte: today,
      },
      startDate: null,
      endDate: today,
    };
  }

  const [year, month] = today
    .split("-")
    .map(Number);

  const start = new Date(
    Date.UTC(
      year,
      month - Number(period),
      1
    )
  );

  const startDate = start
    .toISOString()
    .slice(0, 10);

  return {
    dateFilter: {
      $gte: startDate,
      $lte: today,
    },
    startDate,
    endDate: today,
  };
};

// ==========================================
// SKILL ANALYSIS
// ==========================================

const calculateSkills = (evaluations) => {
  return skills.map((skill) => {
    const values = evaluations
      .map(
        (evaluation) =>
          evaluation.scores?.[skill.key]
      )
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
};

// ==========================================
// ATTENDANCE ANALYSIS
// ==========================================

const calculateAttendance = (
  attendanceRecords,
  studentId = null
) => {
  let present = 0;
  let absent = 0;

  for (const attendance of attendanceRecords) {
    for (const record of attendance.records) {
      if (
        studentId &&
        String(record.student) !== String(studentId)
      ) {
        continue;
      }

      if (record.status === "present") {
        present++;
      }

      if (record.status === "absent") {
        absent++;
      }
    }
  }

  const total = present + absent;

  return {
    total,
    present,
    absent,

    attendanceRate:
      total > 0
        ? round((present / total) * 100)
        : null,

    absentRate:
      total > 0
        ? round((absent / total) * 100)
        : null,
  };
};

// ==========================================
// MONTHLY PERFORMANCE TREND
// ==========================================

const calculateMonthlyTrend = (
  evaluations,
  debates,
  attendanceRecords
) => {
  const monthlyMap = new Map();

  const debateMap = new Map(
    debates.map((debate) => [
      String(debate._id),
      debate,
    ])
  );

  for (const debate of debates) {
    const month = debate.date.slice(0, 7);

    if (!monthlyMap.has(month)) {
      monthlyMap.set(month, {
        month,
        debates: 0,
        scores: [],
        present: 0,
        absent: 0,
      });
    }

    monthlyMap.get(month).debates++;
  }

  for (const evaluation of evaluations) {
    const debate = debateMap.get(
      String(evaluation.debate)
    );

    if (!debate) continue;

    const month = debate.date.slice(0, 7);

    monthlyMap
      .get(month)
      .scores.push(evaluation.totalScore);
  }

  for (const attendance of attendanceRecords) {
    const debate = debateMap.get(
      String(attendance.debate)
    );

    if (!debate) continue;

    const month = debate.date.slice(0, 7);

    const item = monthlyMap.get(month);

    for (const record of attendance.records) {
      if (record.status === "present") {
        item.present++;
      }

      if (record.status === "absent") {
        item.absent++;
      }
    }
  }

  return Array.from(monthlyMap.values())
    .sort((a, b) =>
      a.month.localeCompare(b.month)
    )
    .map((item) => ({
      month: item.month,

      label: new Date(
        `${item.month}-01T00:00:00Z`
      ).toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }),

      debates: item.debates,

      evaluations: item.scores.length,

      averageScore: average(item.scores),

      attendanceRate:
        item.present + item.absent > 0
          ? round(
              (item.present /
                (item.present + item.absent)) *
                100
            )
          : null,
    }));
};

// ==========================================
// FETCH ANALYTICS DATA
// ==========================================

const fetchAnalyticsData = async (dateFilter) => {
  const debates = await Debate.find({
    status: "completed",
    date: dateFilter,
  })
    .select(
      "topic date time participants teamA teamB"
    )
    .sort({
      date: 1,
      time: 1,
      _id: 1,
    })
    .lean();

  const debateIds = debates.map(
    (debate) => debate._id
  );

  const [attendanceRecords, allEvaluations] =
    await Promise.all([
      Attendance.find({
        debate: { $in: debateIds },
      }).lean(),

      Evaluation.find({
        debate: { $in: debateIds },
      }).lean(),
    ]);

  // Only include evaluations of present students
  const presentKeys = new Set();

  for (const attendance of attendanceRecords) {
    for (const record of attendance.records) {
      if (record.status === "present") {
        presentKeys.add(
          `${attendance.debate}:${record.student}`
        );
      }
    }
  }

  const evaluations = allEvaluations.filter(
    (evaluation) =>
      presentKeys.has(
        `${evaluation.debate}:${evaluation.student}`
      ) &&
      Number.isFinite(evaluation.totalScore)
  );

  return {
    debates,
    attendanceRecords,
    evaluations,
  };
};

// ==========================================
// STUDENT PERFORMANCE CALCULATION
// ==========================================

const calculateStudentPerformance = (
  student,
  evaluations,
  debates,
  attendanceRecords
) => {
  const studentId = String(student._id);

  const debateMap = new Map(
    debates.map((debate) => [
      String(debate._id),
      debate,
    ])
  );

  const studentEvaluations = evaluations
    .filter(
      (evaluation) =>
        String(evaluation.student) === studentId
    )
    .sort((a, b) => {
      const debateA = debateMap.get(
        String(a.debate)
      );

      const debateB = debateMap.get(
        String(b.debate)
      );

      return (
        `${debateA.date} ${debateA.time}`.localeCompare(
          `${debateB.date} ${debateB.time}`
        ) ||
        String(a.debate).localeCompare(
          String(b.debate)
        )
      );
    });

  const scores = studentEvaluations.map(
    (evaluation) => evaluation.totalScore
  );

  const firstScore = scores[0] ?? null;

  const latestScore =
    scores[scores.length - 1] ?? null;

  const improvement =
    scores.length >= 2
      ? round(latestScore - firstScore)
      : null;

  const attendance = calculateAttendance(
    attendanceRecords,
    studentId
  );

  const assignedDebates = debates.filter(
    (debate) =>
      debate.participants.some(
        (id) => String(id) === studentId
      )
  ).length;

  return {
    student: student._id,
    name: student.name,
    studentId: student.studentId,
    isActive: student.isActive,

    assignedDebates,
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
    improvement,

    attendance,
    evaluations: studentEvaluations,
  };
};

// ==========================================
// GET OVERALL ANALYTICS
// ==========================================

export const getAnalytics = async (req, res) => {
  try {
    const period = req.query.period || "6";

    const filter = getPeriodFilter(period);

    if (filter.error) {
      return res.status(400).json({
        success: false,
        message: filter.error,
      });
    }

    const {
      debates,
      attendanceRecords,
      evaluations,
    } = await fetchAnalyticsData(
      filter.dateFilter
    );

    const students = await User.find({
      role: "student",
    })
      .select("name studentId isActive")
      .lean();

    const attendance = calculateAttendance(
      attendanceRecords
    );

    const studentPerformance = students.map(
      (student) => {
        const {
          evaluations: studentEvaluations,
          ...performance
        } = calculateStudentPerformance(
          student,
          evaluations,
          debates,
          attendanceRecords
        );

        return performance;
      }
    );

    const rankedStudents = studentPerformance
      .filter(
        (student) =>
          student.evaluatedDebates > 0
      )
      .sort(
        (a, b) =>
          b.averageScore - a.averageScore ||
          b.evaluatedDebates -
            a.evaluatedDebates ||
          a.name.localeCompare(b.name)
      );

    const mostImproved = studentPerformance
      .filter(
        (student) =>
          student.improvement !== null &&
          student.improvement > 0
      )
      .sort(
        (a, b) =>
          b.improvement - a.improvement
      )
      .slice(0, 5);

    const skillAnalysis = calculateSkills(
      evaluations
    );

    const rankedSkills = skillAnalysis
      .filter(
        (skill) =>
          skill.averageScore !== null
      )
      .sort(
        (a, b) =>
          b.averageScore - a.averageScore
      );

    res.status(200).json({
      success: true,

      period,

      dateRange: {
        startDate: filter.startDate,
        endDate: filter.endDate,
      },

      overview: {
        totalStudents: students.length,

        activeStudents: students.filter(
          (student) => student.isActive
        ).length,

        completedDebates: debates.length,

        totalEvaluations: evaluations.length,

        evaluatedStudents: new Set(
          evaluations.map(
            (evaluation) =>
              String(evaluation.student)
          )
        ).size,

        averageScore: average(
          evaluations.map(
            (evaluation) =>
              evaluation.totalScore
          )
        ),

        attendanceRate:
          attendance.attendanceRate,
      },

      attendance,

      monthlyTrend: calculateMonthlyTrend(
        evaluations,
        debates,
        attendanceRecords
      ),

      skillAnalysis,

      strongestSkill:
        rankedSkills[0] || null,

      weakestSkill:
        rankedSkills[rankedSkills.length - 1] ||
        null,

      topPerformers:
        rankedStudents.slice(0, 5),

      mostImproved,

      studentPerformance,
    });

  } catch (error) {
    console.error(
      "Analytics error:",
      error.message
    );

    res.status(500).json({
      success: false,
      message: "Unable to fetch analytics",
    });
  }
};

// ==========================================
// GET INDIVIDUAL STUDENT ANALYTICS
// ==========================================

export const getStudentAnalytics = async (
  req,
  res
) => {
  try {
    const student = await User.findOne({
      _id: req.params.id,
      role: "student",
    })
      .select(
        "name email studentId isActive createdAt"
      )
      .lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const period = req.query.period || "6";

    const filter = getPeriodFilter(period);

    if (filter.error) {
      return res.status(400).json({
        success: false,
        message: filter.error,
      });
    }

    const {
      debates,
      attendanceRecords,
      evaluations,
    } = await fetchAnalyticsData(
      filter.dateFilter
    );

    const performance =
      calculateStudentPerformance(
        student,
        evaluations,
        debates,
        attendanceRecords
      );

    const studentEvaluations =
      performance.evaluations;

    const debateMap = new Map(
      debates.map((debate) => [
        String(debate._id),
        debate,
      ])
    );

    const performanceHistory =
      studentEvaluations.map((evaluation) => {
        const debate = debateMap.get(
          String(evaluation.debate)
        );

        return {
          debateId: debate._id,
          topic: debate.topic,
          date: debate.date,
          time: debate.time,
          team: evaluation.team,
          totalScore: evaluation.totalScore,
          grade: evaluation.grade,
          scores: evaluation.scores,
          feedback: evaluation.feedback,
        };
      });

    const studentDebates = debates.filter(
      (debate) =>
        debate.participants.some(
          (id) =>
            String(id) === String(student._id)
        )
    );

    const studentAttendance =
      attendanceRecords
        .map((attendance) => ({
          ...attendance,

          records: attendance.records.filter(
            (record) =>
              String(record.student) ===
              String(student._id)
          ),
        }))
        .filter(
          (attendance) =>
            attendance.records.length > 0
        );

    const {
      evaluations: rawEvaluations,
      ...overview
    } = performance;

    res.status(200).json({
      success: true,

      period,

      dateRange: {
        startDate: filter.startDate,
        endDate: filter.endDate,
      },

      student,

      overview,

      skillAnalysis: calculateSkills(
        studentEvaluations
      ),

      monthlyTrend: calculateMonthlyTrend(
        studentEvaluations,
        studentDebates,
        studentAttendance
      ),

      performanceHistory,
    });

  } catch (error) {
    console.error(
      "Student analytics error:",
      error.message
    );

    res.status(500).json({
      success: false,
      message:
        "Unable to fetch student analytics",
    });
  }
};