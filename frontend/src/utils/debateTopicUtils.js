export const topicCategories = [
  "general",
  "education",
  "technology",
  "science",
  "society",
  "environment",
  "economy",
  "politics",
  "ethics",
  "health",
  "other",
];

export const topicDifficulties = [
  "beginner",
  "intermediate",
  "advanced",
];

export const formatTopicLabel = (value) => {
  if (!value) return "";

  return value.charAt(0).toUpperCase() + value.slice(1);
};