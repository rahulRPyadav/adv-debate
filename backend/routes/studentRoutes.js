import express from "express";
import mongoose from "mongoose";

import {
  getStudents,
  createStudent,
  getStudent,
  updateStudent,
  updateStudentStatus,
  resetStudentPassword,
} from "../controllers/studentController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Only admin can manage students
router.use(protect);
router.use(authorize("admin"));

router.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid student ID",
    });
  }

  next();
});

router
  .route("/")
  .get(getStudents)
  .post(createStudent);

router
  .route("/:id")
  .get(getStudent)
  .put(updateStudent);

router.patch("/:id/status", updateStudentStatus);

router.patch("/:id/password", resetStudentPassword);

export default router;