import User from "../models/User.js";
import { randomBytes } from "node:crypto";

// Get all students
export const getStudents = async (req, res) => {
  try {
    const students = await User.find({
      role: "student",
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch students",
    });
  }
};

// Create student
export const createStudent = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address",
      });
    }

    if (
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 12 characters and at most 72 bytes",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const studentId =
      "DB-" + randomBytes(5).toString("hex").toUpperCase();

    const student = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      studentId,
      role: "student",
    });

    res.status(201).json({
      success: true,
      message: "Student created successfully",
      student: {
        _id: student._id,
        name: student.name,
        email: student.email,
        studentId: student.studentId,
        isActive: student.isActive,
        createdAt: student.createdAt,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Duplicate student details. Please try again.",
      });
    }

    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Unable to create student",
    });
  }
};

// Get individual student
export const getStudent = async (req, res) => {
  try {
    const student = await User.findOne({
      _id: req.params.id,
      role: "student",
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    res.status(200).json({
      success: true,
      student,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch student",
    });
  }
};

// Update student
export const updateStudent = async (req, res) => {
  try {
    const { name, email } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      !name.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid name and email are required",
      });
    }

    const student = await User.findOne({
      _id: req.params.id,
      role: "student",
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const existingUser = await User.findOne({
      email: email.trim().toLowerCase(),
      _id: { $ne: student._id },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already in use",
      });
    }

    student.name = name.trim();
    student.email = email.trim().toLowerCase();

    await student.save();

    res.status(200).json({
      success: true,
      message: "Student updated successfully",
      student,
    });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 500).json({
      success: false,
      message:
        error.code === 11000
          ? "Email already in use"
          : "Unable to update student",
    });
  }
};

// Activate or deactivate student
export const updateStudentStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Invalid account status",
      });
    }

    const student = await User.findOne({
      _id: req.params.id,
      role: "student",
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    student.isActive = isActive;

    await student.save();

    res.status(200).json({
      success: true,
      message: isActive
        ? "Student activated successfully"
        : "Student deactivated successfully",
      student,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update student status",
    });
  }
};

// Reset student password
export const resetStudentPassword = async (req, res) => {
  try {
    const { password } = req.body;

    if (
      typeof password !== "string" ||
      password.length < 12 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 12 characters and at most 72 bytes",
      });
    }

    const student = await User.findOne({
      _id: req.params.id,
      role: "student",
    }).select("+password");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    student.password = password;

    await student.save();

    res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to reset password",
    });
  }
};