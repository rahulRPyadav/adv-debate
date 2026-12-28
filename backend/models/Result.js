import mongoose from "mongoose";

const teamResultSchema = new mongoose.Schema(
  {
    totalStudents: {
      type: Number,
      required: true,
      min: 1,
    },

    totalScore: {
      type: Number,
      required: true,
      min: 0,
    },

    averageScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
  },
  {
    _id: false,
  }
);

const rankingSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    name: {
      type: String,
      required: true,
    },

    studentId: {
      type: String,
      required: true,
    },

    team: {
      type: String,
      enum: ["A", "B"],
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

    rank: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  {
    _id: false,
  }
);

const resultSchema = new mongoose.Schema(
  {
    debate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Debate",
      required: true,
      unique: true,
    },

    topic: {
      type: String,
      required: true,
    },

    debateDate: {
      type: String,
      required: true,
    },

    teamA: {
      type: teamResultSchema,
      required: true,
    },

    teamB: {
      type: teamResultSchema,
      required: true,
    },

    winner: {
      type: String,
      enum: ["A", "B", "draw"],
      required: true,
    },

    bestSpeakers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    rankings: {
      type: [rankingSchema],
      required: true,
    },

    totalParticipants: {
      type: Number,
      required: true,
    },

    totalPresent: {
      type: Number,
      required: true,
    },

    totalAbsent: {
      type: Number,
      required: true,
    },

    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    publishedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

resultSchema.index({
  publishedAt: -1,
});

resultSchema.index({
  "rankings.student": 1,
});

export default mongoose.model(
  "Result",
  resultSchema
);