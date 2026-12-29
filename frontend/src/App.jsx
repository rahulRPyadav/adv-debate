import { lazy } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { Toaster } from "react-hot-toast";

// Authentication
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";

// Layouts
import AdminLayout from "./layouts/AdminLayout";
import StudentLayout from "./layouts/StudentLayout";

// Login
import Login from "./pages/auth/Login";

// ==========================================
// ADMIN LAZY LOADING
// ==========================================

const AdminDashboard = lazy(() =>
  import("./pages/admin/Dashboard")
);

const Students = lazy(() =>
  import("./pages/admin/Students")
);

const Debates = lazy(() =>
  import("./pages/admin/Debates")
);

const AdminCalendar = lazy(() =>
  import("./pages/admin/Calendar")
);

const TopicLibrary = lazy(() =>
  import("./pages/admin/TopicLibrary")
);

const Teams = lazy(() =>
  import("./pages/admin/Teams")
);

const Attendance = lazy(() =>
  import("./pages/admin/Attendance")
);

const Evaluation = lazy(() =>
  import("./pages/admin/Evaluation")
);

const Results = lazy(() =>
  import("./pages/admin/Results")
);

const Analytics = lazy(() =>
  import("./pages/admin/Analytics")
);

const Reports = lazy(() =>
  import("./pages/admin/Reports")
);

const Settings = lazy(() =>
  import("./pages/admin/Settings")
);

// ==========================================
// STUDENT LAZY LOADING
// ==========================================

const StudentDashboard = lazy(() =>
  import("./pages/student/Dashboard")
);

const StudentDebates = lazy(() =>
  import("./pages/student/Debates")
);

const StudentCalendar = lazy(() =>
  import("./pages/student/Calendar")
);

const StudentTeams = lazy(() =>
  import("./pages/student/Teams")
);

const StudentAttendance = lazy(() =>
  import("./pages/student/Attendance")
);

const StudentPerformance = lazy(() =>
  import("./pages/student/Performance")
);

const StudentResults = lazy(() =>
  import("./pages/student/Results")
);

const StudentFeedback = lazy(() =>
  import("./pages/student/Feedback")
);

const StudentLeaderboard = lazy(() =>
  import("./pages/student/Leaderboard")
);

// Student Achievements
const StudentAchievements = lazy(() =>
  import("./pages/student/Achievements")
);

const StudentProfile = lazy(() =>
  import("./pages/student/Profile")
);

// Shared notifications
const Notifications = lazy(() =>
  import("./pages/shared/Notifications")
);

// ==========================================
// MAIN APP
// ==========================================

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: "#ffffff",
              color: "#292524",
              border: "1px solid #e7e5e4",
              borderRadius: "12px",
              fontSize: "14px",
            },
          }}
        />

        <Routes>

          {/* DEFAULT ROUTE */}
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          <Route
            path="/login"
            element={<Login />}
          />

          {/* ADMIN ROUTES */}
          <Route
            element={<ProtectedRoute role="admin" />}
          >

            <Route
              path="/admin"
              element={<AdminLayout />}
            >

              <Route
                index
                element={<Navigate to="dashboard" replace />}
              />

              <Route
                path="dashboard"
                element={<AdminDashboard />}
              />

              <Route
                path="students"
                element={<Students />}
              />

              <Route
                path="debates"
                element={<Debates />}
              />

              <Route
                path="calendar"
                element={<AdminCalendar />}
              />

              <Route
                path="topics"
                element={<TopicLibrary />}
              />

              <Route
                path="teams"
                element={<Teams />}
              />

              <Route
                path="attendance"
                element={<Attendance />}
              />

              <Route
                path="evaluation"
                element={<Evaluation />}
              />

              <Route
                path="results"
                element={<Results />}
              />

              <Route
                path="analytics"
                element={<Analytics />}
              />

              <Route
                path="reports"
                element={<Reports />}
              />

              <Route
                path="notifications"
                element={<Notifications />}
              />

              <Route
                path="settings"
                element={<Settings />}
              />

            </Route>

          </Route>

          {/* STUDENT ROUTES */}
          <Route
            element={<ProtectedRoute role="student" />}
          >

            <Route
              path="/student"
              element={<StudentLayout />}
            >

              <Route
                index
                element={<Navigate to="dashboard" replace />}
              />

              <Route
                path="dashboard"
                element={<StudentDashboard />}
              />

              <Route
                path="debates"
                element={<StudentDebates />}
              />

              <Route
                path="calendar"
                element={<StudentCalendar />}
              />

              <Route
                path="teams"
                element={<StudentTeams />}
              />

              <Route
                path="attendance"
                element={<StudentAttendance />}
              />

              <Route
                path="performance"
                element={<StudentPerformance />}
              />

              <Route
                path="results"
                element={<StudentResults />}
              />

              <Route
                path="feedback"
                element={<StudentFeedback />}
              />

              <Route
                path="leaderboard"
                element={<StudentLeaderboard />}
              />

              {/* Achievements */}
              <Route
                path="achievements"
                element={<StudentAchievements />}
              />

              <Route
                path="notifications"
                element={<Notifications />}
              />

              <Route
                path="profile"
                element={<StudentProfile />}
              />

            </Route>

          </Route>

          {/* INVALID ROUTE */}
          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />

        </Routes>

      </AuthProvider>
    </BrowserRouter>
  );
}