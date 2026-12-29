const getId = (value) =>
  String(value?._id ?? value ?? "");

// Create achievement with progress
const createAchievement = ({
  id,
  title,
  description,
  progress,
  target,
  unlockedAt,
  unit,
}) => {
  const unlocked = Boolean(unlockedAt);

  const currentProgress = Math.min(
    target,
    Math.max(0, progress)
  );

  return {
    id,
    title,
    description,
    progress: currentProgress,
    target,
    unit,
    unlocked,

    percentage: unlocked
      ? 100
      : Math.min(
          99,
          Math.floor(
            (currentProgress / target) * 100
          )
        ),

    unlockedAt: unlockedAt || null,
  };
};

// ==========================================
// CALCULATE STUDENT ACHIEVEMENTS
// ==========================================

export const calculateAchievements = (
  results,
  studentId
) => {
  const id = getId(studentId);

  const records = [];

  // Extract published student results
  for (const result of results) {
    if (!result.publishedAt) continue;

    const publishedAt = new Date(result.publishedAt);

    if (
      Number.isNaN(publishedAt.getTime()) ||
      publishedAt.getTime() > Date.now()
    ) {
      continue;
    }

    const ranking = result.rankings?.find(
      (item) => getId(item.student) === id
    );

    if (!ranking) continue;

    records.push({
      score: ranking.totalScore,
      rank: ranking.rank,
      publishedAt,

      bestSpeaker:
        result.bestSpeakers?.some(
          (student) => getId(student) === id
        ) || false,
    });
  }

  // Oldest results first
  records.sort(
    (a, b) => a.publishedAt - b.publishedAt
  );

  // ==========================================
  // STUDENT STATISTICS
  // ==========================================

  const totalDebates = records.length;

  const validScores = records
    .map((record) => record.score)
    .filter(
      (score) =>
        Number.isFinite(score) &&
        score >= 0 &&
        score <= 100
    );

  const highestScore = validScores.length
    ? Math.max(...validScores)
    : null;

  const averageScore = validScores.length
    ? Math.round(
        (
          validScores.reduce(
            (sum, score) => sum + score,
            0
          ) / validScores.length
        ) * 100
      ) / 100
    : null;

  const bestSpeakerRecords = records.filter(
    (record) => record.bestSpeaker
  );

  const firstRankRecords = records.filter(
    (record) => record.rank === 1
  );

  const highScoreRecord = records.find(
    (record) =>
      Number.isFinite(record.score) &&
      record.score >= 80 &&
      record.score <= 100
  );

  const outstandingScoreRecord = records.find(
    (record) =>
      Number.isFinite(record.score) &&
      record.score >= 90 &&
      record.score <= 100
  );

  // ==========================================
  // ACHIEVEMENT DEFINITIONS
  // ==========================================

  const achievements = [

    createAchievement({
      id: "first-debate",
      title: "First Debate",
      description: "Receive your first published debate result.",
      progress: totalDebates,
      target: 1,
      unit: "debates",
      unlockedAt: records[0]?.publishedAt,
    }),

    createAchievement({
      id: "active-debater",
      title: "Active Debater",
      description: "Receive 5 published debate results.",
      progress: totalDebates,
      target: 5,
      unit: "debates",
      unlockedAt: records[4]?.publishedAt,
    }),

    createAchievement({
      id: "experienced-debater",
      title: "Experienced Debater",
      description: "Receive 10 published debate results.",
      progress: totalDebates,
      target: 10,
      unit: "debates",
      unlockedAt: records[9]?.publishedAt,
    }),

    createAchievement({
      id: "high-scorer",
      title: "High Scorer",
      description: "Achieve a score of 80 or higher.",
      progress: highestScore ?? 0,
      target: 80,
      unit: "points",
      unlockedAt: highScoreRecord?.publishedAt,
    }),

    createAchievement({
      id: "outstanding-performer",
      title: "Outstanding Performer",
      description: "Achieve a score of 90 or higher.",
      progress: highestScore ?? 0,
      target: 90,
      unit: "points",
      unlockedAt: outstandingScoreRecord?.publishedAt,
    }),

    createAchievement({
      id: "best-speaker",
      title: "Best Speaker",
      description: "Earn your first Best Speaker award.",
      progress: bestSpeakerRecords.length,
      target: 1,
      unit: "awards",
      unlockedAt: bestSpeakerRecords[0]?.publishedAt,
    }),

    createAchievement({
      id: "champion",
      title: "Champion",
      description: "Achieve rank number one in a debate.",
      progress: firstRankRecords.length,
      target: 1,
      unit: "wins",
      unlockedAt: firstRankRecords[0]?.publishedAt,
    }),

    createAchievement({
      id: "master-debater",
      title: "Master Debater",
      description: "Receive 25 published debate results.",
      progress: totalDebates,
      target: 25,
      unit: "debates",
      unlockedAt: records[24]?.publishedAt,
    }),

  ];

  // Achievement summary
  const unlockedCount = achievements.filter(
    (achievement) => achievement.unlocked
  ).length;

  return {
    achievements,

    summary: {
      totalAchievements: achievements.length,

      unlockedAchievements: unlockedCount,

      lockedAchievements:
        achievements.length - unlockedCount,

      completionPercentage: Math.round(
        (unlockedCount / achievements.length) * 100
      ),
    },

    stats: {
      totalDebates,
      highestScore,
      averageScore,
      bestSpeakerAwards: bestSpeakerRecords.length,
      firstPlaceFinishes: firstRankRecords.length,
    },
  };
};