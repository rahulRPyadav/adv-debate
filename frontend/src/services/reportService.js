import api from "./api";

// ==========================================
// HELPERS
// ==========================================

const get = async (path) => {
  const response = await api.get(path);
  return response.data;
};

const display = (value) => value ?? "—";

const formatDate = (date) => {
  if (!date) return "—";

  return String(date)
    .slice(0, 10)
    .split("-")
    .reverse()
    .join("/");
};

const percentage = (value) =>
  value == null ? "—" : `${value}%`;

const winnerName = (winner) =>
  winner === "draw"
    ? "Draw"
    : winner
    ? `Team ${winner}`
    : "Not published";

// ==========================================
// REPORT OPTIONS
// ==========================================

export const getReportOptions = async () => {
  const [students, debates] = await Promise.all([
    get("/students"),
    get("/debates"),
  ]);

  return {
    students: students.students || [],
    debates: debates.debates || [],
  };
};

// ==========================================
// INDIVIDUAL STUDENT REPORT
// ==========================================

export const getStudentReport = async (studentId) => {
  const [profile, attendance, performance] =
    await Promise.all([
      get(`/students/${studentId}`),
      get(`/attendance/student/${studentId}`),
      get(`/evaluations/student/${studentId}`),
    ]);

  const student = profile.student;
  const stats = performance.stats;

  return {
    title: "Student Progress Report",
    subtitle: student.name,
    filename: `student-${student.studentId}`,

    summary: [
      ["Student Name", student.name],
      ["Student ID", student.studentId],
      ["Email", student.email],
      ["Status", student.isActive ? "Active" : "Inactive"],
      ["Attendance", percentage(attendance.stats.percentage)],
      ["Evaluated Debates", stats.totalEvaluations],
      ["Average Score", display(stats.averageScore)],
      ["Highest Score", display(stats.highestScore)],
    ],

    sections: [
      {
        title: "Attendance History",
        headers: ["Debate", "Date", "Team", "Status"],
        rows: attendance.history.map((item) => [
          item.debate?.topic || "—",
          formatDate(item.debate?.date),
          item.team,
          item.status,
        ]),
      },

      {
        title: "Evaluation History",
        headers: [
          "Debate",
          "Date",
          "Score / 100",
          "Grade",
        ],
        rows: performance.evaluations.map((item) => [
          item.debate?.topic || "—",
          formatDate(item.debate?.date),
          item.totalScore,
          item.grade,
        ]),
      },

      {
        title: "Evaluator Feedback",
        headers: [
          "Debate",
          "Strengths",
          "Improvements",
          "Feedback",
        ],
        rows: performance.evaluations.map((item) => [
          item.debate?.topic || "—",
          item.strengths || "—",
          item.improvements || "—",
          item.feedback || "—",
        ]),
      },
    ],
  };
};

// ==========================================
// INDIVIDUAL DEBATE REPORT
// ==========================================

export const getDebateReport = async (debateId) => {
  const [debateData, attendanceData, evaluationData] =
    await Promise.all([
      get(`/debates/${debateId}`),
      get(`/attendance/debate/${debateId}`),
      get(`/evaluations/debate/${debateId}`),
    ]);

  const debate = debateData.debate;

  let result = null;

  try {
    const response = await get(
      `/results/debate/${debateId}`
    );

    result = response.result;
  } catch (error) {
    if (error.response?.status !== 404) {
      throw error;
    }
  }

  const attendanceRecords =
    attendanceData.attendance?.records || [];

  const evaluations =
    evaluationData.evaluations || [];

  return {
    title: "Debate Report",
    subtitle: debate.topic,
    filename: `debate-${debate.date}-${debateId.slice(-6)}`,

    summary: [
      ["Topic", debate.topic],
      ["Date", formatDate(debate.date)],
      ["Time", debate.time],
      ["Duration", `${debate.duration} minutes`],
      ["Status", debate.status],
      ["Participants", debate.participants.length],
      ["Teams Generated", debate.teamsGenerated ? "Yes" : "No"],
      ["Attendance Marked", attendanceData.isMarked ? "Yes" : "No"],
      ["Winner", winnerName(result?.winner)],
    ],

    sections: [
      {
        title: "Team A - For the Topic",
        headers: ["Student Name", "Student ID"],
        rows: (debate.teamA || []).map((student) => [
          student.name,
          student.studentId,
        ]),
      },

      {
        title: "Team B - Against the Topic",
        headers: ["Student Name", "Student ID"],
        rows: (debate.teamB || []).map((student) => [
          student.name,
          student.studentId,
        ]),
      },

      {
        title: "Attendance",
        headers: ["Student", "Team", "Status"],
        rows: attendanceRecords.map((item) => [
          item.student?.name || "—",
          item.team,
          item.status,
        ]),
      },

      {
        title: "Evaluations",
        headers: ["Student", "Team", "Score / 100", "Grade"],
        rows: evaluations.map((item) => [
          item.student?.name || "—",
          item.team,
          item.totalScore,
          item.grade,
        ]),
      },

      {
        title: "Published Rankings",
        headers: ["Rank", "Student", "Team", "Score", "Grade"],
        rows: (result?.rankings || []).map((item) => [
          item.rank,
          item.name,
          item.team,
          item.totalScore,
          item.grade,
        ]),
      },
    ],
  };
};

// ==========================================
// ATTENDANCE REPORT
// ==========================================

export const getAttendanceReport = async () => {
  const data = await get("/attendance");

  const history = data.history.filter((item) =>
    ["ongoing", "completed"].includes(item.debate?.status)
  );

  const records = history.flatMap(
    (item) => item.records
  );

  const present = records.filter(
    (item) => item.status === "present"
  ).length;

  const absent = records.filter(
    (item) => item.status === "absent"
  ).length;

  const rate = present + absent
    ? `${(
        (present / (present + absent)) * 100
      ).toFixed(2)}%`
    : "—";

  return {
    title: "Attendance Report",
    subtitle: "All-time marked attendance",
    filename: "attendance-report",

    summary: [
      ["Marked Debates", history.length],
      ["Total Records", records.length],
      ["Present", present],
      ["Absent", absent],
      ["Attendance Rate", rate],
    ],

    sections: [
      {
        title: "Attendance Records",
        headers: [
          "Debate",
          "Date",
          "Student",
          "Team",
          "Status",
        ],
        rows: history.flatMap((item) =>
          item.records.map((record) => [
            item.debate?.topic || "—",
            formatDate(item.debate?.date),
            record.student?.name || "—",
            record.team,
            record.status,
          ])
        ),
      },
    ],
  };
};

// ==========================================
// PERFORMANCE REPORT
// ==========================================

export const getPerformanceReport = async () => {
  const data = await get("/evaluations");

  const stats = data.stats;

  return {
    title: "Performance Report",
    subtitle: "All valid student evaluations",
    filename: "performance-report",

    summary: [
      ["Total Evaluations", stats.totalEvaluations],
      ["Average Score", display(stats.averageScore)],
      ["Highest Score", display(stats.highestScore)],
      ["Lowest Score", display(stats.lowestScore)],
    ],

    sections: [
      {
        title: "Overall Skill Analysis",
        headers: ["Skill", "Average / 20"],
        rows: [
          [
            "Communication",
            display(stats.averageScores?.communication),
          ],
          [
            "Confidence",
            display(stats.averageScores?.confidence),
          ],
          [
            "Topic Knowledge",
            display(stats.averageScores?.topicKnowledge),
          ],
          [
            "Logical Reasoning",
            display(stats.averageScores?.logicalReasoning),
          ],
          [
            "Listening & Rebuttal",
            display(stats.averageScores?.listeningRebuttal),
          ],
        ],
      },

      {
        title: "Individual Evaluation Records",
        headers: [
          "Student",
          "Debate",
          "Date",
          "Score",
          "Grade",
        ],
        rows: data.evaluations.map((item) => [
          item.student?.name || "—",
          item.debate?.topic || "—",
          formatDate(item.debate?.date),
          item.totalScore,
          item.grade,
        ]),
      },
    ],
  };
};

// ==========================================
// LEADERBOARD REPORT
// ==========================================

export const getLeaderboardReport = async () => {
  const data = await get("/results/leaderboard");

  return {
    title: "Leaderboard Report",
    subtitle: "Rankings based on published results",
    filename: "leaderboard-report",

    summary: [
      ["Ranked Students", data.count],
      ["Published Debates", data.totalPublishedDebates],
      [
        "Highest Average",
        display(data.leaderboard[0]?.averageScore),
      ],
    ],

    sections: [
      {
        title: "Overall Student Rankings",
        headers: [
          "Rank",
          "Student",
          "Debates",
          "Average",
          "Highest",
          "Wins",
          "Awards",
        ],
        rows: data.leaderboard.map((item) => [
          item.rank,
          item.name,
          item.totalDebates,
          item.averageScore,
          item.highestScore,
          item.wins,
          item.bestSpeakerAwards,
        ]),
      },
    ],
  };
};

// ==========================================
// MONTHLY REPORT
// ==========================================

export const getMonthlyReport = async (month) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error("Please select a valid month");
  }

  const [debateData, attendanceData, evaluationData, resultData] =
    await Promise.all([
      get("/debates"),
      get("/attendance"),
      get("/evaluations"),
      get("/results"),
    ]);

  const debates = debateData.debates.filter(
    (item) => item.date?.startsWith(month)
  );

  const ids = new Set(
    debates.map((item) => String(item._id))
  );

  const attendance = attendanceData.history.filter(
    (item) =>
      ids.has(String(item.debate?._id)) &&
      ["ongoing", "completed"].includes(item.debate?.status)
  );

  const evaluations = evaluationData.evaluations.filter(
    (item) => ids.has(String(item.debate?._id))
  );

  const results = resultData.results.filter(
    (item) => item.debateDate?.startsWith(month)
  );

  const records = attendance.flatMap(
    (item) => item.records
  );

  const present = records.filter(
    (item) => item.status === "present"
  ).length;

  const absent = records.filter(
    (item) => item.status === "absent"
  ).length;

  const average = evaluations.length
    ? (
        evaluations.reduce(
          (sum, item) => sum + item.totalScore,
          0
        ) / evaluations.length
      ).toFixed(2)
    : "—";

  const monthName = new Date(
    `${month}-01T00:00:00Z`
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return {
    title: "Monthly Debate Report",
    subtitle: monthName,
    filename: `monthly-report-${month}`,

    summary: [
      ["Reporting Month", monthName],
      ["Total Debates", debates.length],
      [
        "Completed Debates",
        debates.filter(
          (item) => item.status === "completed"
        ).length,
      ],
      [
        "Cancelled Debates",
        debates.filter(
          (item) => item.status === "cancelled"
        ).length,
      ],
      ["Present Records", present],
      ["Absent Records", absent],
      [
        "Attendance Rate",
        present + absent
          ? `${(
              (present / (present + absent)) * 100
            ).toFixed(2)}%`
          : "—",
      ],
      ["Evaluations", evaluations.length],
      ["Average Evaluation Score", average],
      ["Published Results", results.length],
    ],

    sections: [
      {
        title: "Monthly Debate Activity",
        headers: [
          "Topic",
          "Date",
          "Participants",
          "Status",
        ],
        rows: debates.map((item) => [
          item.topic,
          formatDate(item.date),
          item.participants.length,
          item.status,
        ]),
      },

      {
        title: "Monthly Evaluations",
        headers: [
          "Student",
          "Debate",
          "Score",
          "Grade",
        ],
        rows: evaluations.map((item) => [
          item.student?.name || "—",
          item.debate?.topic || "—",
          item.totalScore,
          item.grade,
        ]),
      },

      {
        title: "Published Debate Results",
        headers: [
          "Debate",
          "Date",
          "Winner",
          "Team A Avg.",
          "Team B Avg.",
        ],
        rows: results.map((item) => [
          item.topic,
          formatDate(item.debateDate),
          winnerName(item.winner),
          item.teamA.averageScore,
          item.teamB.averageScore,
        ]),
      },
    ],
  };
};