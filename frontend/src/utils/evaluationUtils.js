export const evaluationCriteria = [
  {
    key: "communication",
    label: "Communication Skills",
    description: "Clarity, fluency and presentation",
  },
  {
    key: "confidence",
    label: "Confidence",
    description: "Body language and self-confidence",
  },
  {
    key: "topicKnowledge",
    label: "Topic Knowledge",
    description: "Understanding and preparation",
  },
  {
    key: "logicalReasoning",
    label: "Logical Reasoning",
    description: "Arguments, evidence and structure",
  },
  {
    key: "listeningRebuttal",
    label: "Listening & Rebuttal",
    description: "Listening and counterarguments",
  },
];

export const createEmptyScores = () => ({
  communication: "",
  confidence: "",
  topicKnowledge: "",
  logicalReasoning: "",
  listeningRebuttal: "",
});

export const calculateTotal = (scores) => {
  return evaluationCriteria.reduce(
    (total, item) =>
      total + (Number(scores[item.key]) || 0),
    0
  );
};

export const calculateGrade = (score) => {
  if (score >= 90) {
    return {
      grade: "A+",
      performance: "Outstanding",
      color: "text-green-700 bg-green-50",
    };
  }

  if (score >= 80) {
    return {
      grade: "A",
      performance: "Excellent",
      color: "text-green-700 bg-green-50",
    };
  }

  if (score >= 70) {
    return {
      grade: "B+",
      performance: "Very Good",
      color: "text-blue-700 bg-blue-50",
    };
  }

  if (score >= 60) {
    return {
      grade: "B",
      performance: "Good",
      color: "text-blue-700 bg-blue-50",
    };
  }

  if (score >= 40) {
    return {
      grade: "C",
      performance: "Average",
      color: "text-orange-700 bg-orange-50",
    };
  }

  return {
    grade: "D",
    performance: "Needs Improvement",
    color: "text-red-700 bg-red-50",
  };
};

export const formatDebateDate = (date) => {
  if (!date) return "—";

  return new Date(
    `${date}T00:00:00`
  ).toLocaleDateString("en-IN");
};