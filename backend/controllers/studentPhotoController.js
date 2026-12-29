import jpeg from "jpeg-js";
import StudentPhoto from "../models/StudentPhoto.js";
import mongoose from "mongoose";

const PREFIX = "data:image/jpeg;base64,";
const MAX_BYTES = 64 * 1024;
const MAX_ENCODED = 4 * Math.ceil(MAX_BYTES / 3);

// Validate and compress photo
const normalizePhoto = (photo) => {
  if (
    typeof photo !== "string" ||
    !photo.startsWith(PREFIX) ||
    photo.length > PREFIX.length + MAX_ENCODED
  ) {
    return null;
  }

  const base64 = photo.slice(PREFIX.length);

  if (
    !base64 ||
    base64.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)
  ) {
    return null;
  }

  const input = Buffer.from(base64, "base64");

  if (
    input.length < 4 ||
    input.length > MAX_BYTES ||
    input.toString("base64") !== base64 ||
    input[0] !== 0xff ||
    input[1] !== 0xd8 ||
    input[input.length - 2] !== 0xff ||
    input[input.length - 1] !== 0xd9
  ) {
    return null;
  }

  try {
    const decoded = jpeg.decode(input, {
      maxResolutionInMP: 1,
      maxMemoryUsageInMB: 32,
      tolerantDecoding: false,
      formatAsRGBA: true,
    });

    if (
      decoded.width !== 320 ||
      decoded.height !== 320
    ) {
      return null;
    }

    const pixels = {
      data: decoded.data,
      width: decoded.width,
      height: decoded.height,
    };

    for (const quality of [75, 60, 45, 30]) {
      const output = jpeg.encode(
        pixels,
        quality
      ).data;

      if (output.length <= MAX_BYTES) {
        return (
          PREFIX +
          Buffer.from(output).toString("base64")
        );
      }
    }

  } catch {
    return null;
  }

  return null;
};

// ==========================================
// GET PROFILE PHOTO
// ==========================================

export const getMyPhoto = async (req, res) => {
  try {
    const record = await StudentPhoto.findById(
      req.user._id
    )
      .select("photo")
      .lean();

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      photo: record?.photo || "",
    });

  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load profile photo",
    });
  }
};

// ==========================================
// UPLOAD OR CHANGE PHOTO
// ==========================================

export const updateMyPhoto = async (req, res) => {
  try {
    const photo = normalizePhoto(req.body?.photo);

    if (!photo) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid profile image. Select a valid photo.",
      });
    }

    await StudentPhoto.findOneAndUpdate(
      {
        _id: req.user._id,
      },
      {
        $set: { photo },
      },
      {
        upsert: true,
        runValidators: true,
      }
    );

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      message: "Profile photo updated",
      photo,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Please try uploading again",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update profile photo",
    });
  }
};

// ==========================================
// REMOVE PROFILE PHOTO
// ==========================================

export const removeMyPhoto = async (req, res) => {
  try {
    await StudentPhoto.deleteOne({
      _id: req.user._id,
    });

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      message: "Profile photo removed",
      photo: "",
    });

  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to remove profile photo",
    });
  }
};





// ==========================================
// GET STUDENT PROFILE PHOTO (ADMIN & STUDENT)
// ==========================================

export const getStudentPhoto = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!["admin", "student"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const { studentId } = req.params;

    if (!mongoose.isObjectIdOrHexString(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const record = await StudentPhoto.findById(studentId)
      .select("photo")
      .lean();

    res.set("Cache-Control", "private, no-store");

    return res.status(200).json({
      success: true,
      photo: record?.photo || "",
    });

  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to load student profile photo",
    });
  }
};