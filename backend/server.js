import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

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
import studentPhotoRoutes from "./routes/studentPhotoRoutes.js";
import searchRoutes from "./routes/searchRoutes.js";
import debateTopicRoutes from "./routes/debateTopicRoutes.js";
import achievementRoutes from "./routes/achievementRoutes.js";
import pushRoutes from "./routes/pushRoutes.js";

dotenv.config();

const app = express();

const PORT = Number(process.env.PORT || 5000);

const isProduction =
  process.env.NODE_ENV === "production";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const frontendDist = path.resolve(
  __dirname,
  "../frontend/dist"
);

const frontendIndex = path.join(
  frontendDist,
  "index.html"
);

// ==========================================
// MIDDLEWARE
// ==========================================

if (isProduction) {
  app.set("trust proxy", 1);
}

app.use(helmet());

if (!isProduction) {
  app.use(
  cors({
    origin: [
      process.env.FRONTEND_URL || "http://localhost:5173",
      "http://localhost:5173",
      "http://localhost:4173",
    ],
    credentials: true,
  })
);
}

app.use(express.json());

app.use(
  express.urlencoded({
    extended: true,
  })
);

app.use(cookieParser());

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "Healthy",
  });
});

// Development root route
if (!isProduction) {
  app.get("/", (req, res) => {
    res.status(200).json({
      success: true,
      message: "RP DebateHub API is running",
    });
  });
}

// ==========================================
// API ROUTES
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

app.use("/api/student", studentPortalRoutes);

app.use("/api/notifications", notificationRoutes);

app.use("/api/admin/settings", adminSettingsRoutes);

app.use("/api/student-photos", studentPhotoRoutes);

app.use("/api/search", searchRoutes);

app.use("/api/debate-topics", debateTopicRoutes);

app.use("/api/achievements", achievementRoutes);

app.use("/api/push", pushRoutes);


// ==========================================
// UNKNOWN API ROUTES
// ==========================================

app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// ==========================================
// PRODUCTION FRONTEND
// ==========================================

if (isProduction) {
  if (!existsSync(frontendIndex)) {
    console.error("Frontend production build not found");
    process.exit(1);
  }

  app.use(express.static(frontendDist));

  app.get("/{*path}", (req, res, next) => {
    if (
      path.extname(req.path) ||
      !req.accepts("html")
    ) {
      return next();
    }

    res.sendFile(frontendIndex);
  });
}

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

    app.listen(PORT, "0.0.0.0", () => {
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