import mongoose from "mongoose";

const scoreSchema = new mongoose.Schema(
  {
    communication: {
      type: Number,
      required: true,
      min: 0,
      max: 20,
    },

    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 20,
    },

    topicKnowledge: {
      type: Number,
      required: true,
      min: 0,
      max: 20,
    },

    logicalReasoning: {
      type: Number,
      required: true,
      min: 0,
      max: 20,
    },

    listeningRebuttal: {
      type: Number,
      required: true,
      min: 0,
      max: 20,
    },
  },
  {
    _id: false,
  }
);

const evaluationSchema = new mongoose.Schema(
  {
    debate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Debate",
      required: true,
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    team: {
      type: String,
      enum: ["A", "B"],
      required: true,
    },

    scores: {
      type: scoreSchema,
      required: true,
    },

    totalScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    grade: {
      type: String,
      enum: ["A+", "A", "B+", "B", "C", "D"],
      required: true,
    },

    performance: {
      type: String,
      enum: [
        "Outstanding",
        "Excellent",
        "Very Good",
        "Good",
        "Average",
        "Needs Improvement",
      ],
      required: true,
    },

    strengths: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    improvements: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    feedback: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: "",
    },

    evaluatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    evaluatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// One evaluation per student per debate
evaluationSchema.index(
  {
    debate: 1,
    student: 1,
  },
  {
    unique: true,
  }
);

// Student performance history index
evaluationSchema.index({
  student: 1,
  evaluatedAt: -1,
});

export default mongoose.model(
  "Evaluation",
  evaluationSchema
);