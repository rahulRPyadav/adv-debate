import mongoose from "mongoose";

const debateTopicSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: "",
    },

    category: {
      type: String,
      enum: [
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
      ],
      default: "general",
    },

    difficulty: {
      type: String,
      enum: [
        "beginner",
        "intermediate",
        "advanced",
      ],
      default: "intermediate",
    },

    isArchived: {
      type: Boolean,
      default: false,
    },

    archivedAt: {
      type: Date,
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

debateTopicSchema.index({
  isArchived: 1,
  category: 1,
  difficulty: 1,
  createdAt: -1,
});

export default mongoose.model(
  "DebateTopic",
  debateTopicSchema
);