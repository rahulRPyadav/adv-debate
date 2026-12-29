import express from "express";

import {
  getStudentPhoto,
} from "../controllers/studentPhotoController.js";

import {
  protect,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/:studentId", protect, getStudentPhoto);

export default router;