import mongoose from "mongoose";

const studentPhotoSchema = new mongoose.Schema(
  {
    _id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    photo: {
      type: String,
      required: true,
      maxlength: 88000,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model(
  "StudentPhoto",
  studentPhotoSchema
);