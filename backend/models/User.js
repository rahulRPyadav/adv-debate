import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 12,
      select: false,
    },

    role: {
      type: String,
      enum: ["admin", "student"],
      default: "student",
    },

    studentId: {
      type: String,
      unique: true,
      sparse: true,
    },

    profileImage: {
      type: String,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Incremented when an administrator revokes existing JWT sessions.
    sessionVersion: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },

    adminPreferences: {
      defaultDebateDuration: {
        type: Number,
        default: 30,
        min: 5,
        max: 300,
        validate: Number.isInteger,
      },
      notificationRefreshSeconds: {
        type: Number,
        enum: [15, 30, 60, 120],
        default: 30,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 12);
});

// Compare password
userSchema.methods.matchPassword = async function (password) {
  return bcrypt.compare(password, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;