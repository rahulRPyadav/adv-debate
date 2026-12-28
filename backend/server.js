import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";

import connectDB from "./config/db.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import debateRoutes from "./routes/debateRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import evaluationRoutes from "./routes/evaluationRoutes.js";
import resultRoutes from "./routes/resultRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import studentPortalRoutes from "./routes/studentPortalRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import adminSettingsRoutes from "./routes/adminSettingsRoutes.js";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);

app.use(express.json());

app.use(
  express.urlencoded({
    extended: true,
  })
);

app.use(cookieParser());

// ==========================================
// BASE ROUTES
// ==========================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "RP DebateHub API is running",
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "Healthy",
  });
});

// ==========================================
// AUTH & ADMIN ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

app.use("/api/students", studentRoutes);

app.use("/api/debates", debateRoutes);

app.use("/api/teams", teamRoutes);

app.use("/api/attendance", attendanceRoutes);

app.use("/api/evaluations", evaluationRoutes);

app.use("/api/results", resultRoutes);

app.use("/api/analytics", analyticsRoutes);

app.use("/api/dashboard", dashboardRoutes);

// ==========================================
// STUDENT PORTAL
// ==========================================

app.use("/api/student", studentPortalRoutes);

// ==========================================
// NOTIFICATIONS
// ==========================================

app.use("/api/notifications", notificationRoutes);

app.use("/api/admin/settings", adminSettingsRoutes);

// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log("RP DebateHub Server Running");
      console.log(`http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error(
      "Server startup failed:",
      error.message
    );

    process.exit(1);
  }
};

startServer();