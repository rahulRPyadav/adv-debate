import { useState } from "react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Menu,
  ChevronDown,
  UserRound,
  LogOut,
} from "lucide-react";

import toast from "react-hot-toast";
import useAuth from "../../hooks/useAuth";

import NotificationBell from "../notifications/NotificationBell";
import ThemeToggle from "../common/ThemeToggle";
import GlobalSearch from "../common/GlobalSearch";
import { StudentAvatar } from "./StudentPhoto";

const titles = {
  dashboard: "Dashboard",
  debates: "My Debates",
  calendar: "Calendar",
  teams: "My Team",
  attendance: "Attendance",
  performance: "My Performance",
  results: "My Results",
  feedback: "Feedback",
  leaderboard: "Leaderboard",
  achievements: "My Achievements",
  profile: "My Profile",
  notifications: "Notifications",
};

export default function StudentNavbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const page = location.pathname
    .split("/")
    .filter(Boolean)
    .pop();

  const handleLogout = async () => {
    try {
      setLoggingOut(true);

      await logout();

      toast.success("Logged out successfully");

      navigate("/login", { replace: true });
    } catch {
      toast.error("Unable to logout");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-17 items-center justify-between border-b border-border bg-surface px-4 sm:px-6">

      <div className="flex min-w-0 items-center gap-3">

        <button
          onClick={onMenuClick}
          aria-label="Open menu"
          className="shrink-0 text-muted lg:hidden"
        >
          <Menu size={24} />
        </button>

        <h2 className="truncate text-sm font-semibold sm:text-base">
          {titles[page] || "Student Portal"}
        </h2>

      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">

        {/* Global Search */}
        <GlobalSearch role="student" />

        {/* Dark Mode Toggle */}
        <ThemeToggle />

        {/* Notifications */}
        <NotificationBell
          role="student"
          onOpen={() => setOpen(false)}
        />

        {/* Student Account */}
        <div className="relative">

          <button
            onClick={() => setOpen(!open)}
            aria-label="Account menu"
            aria-expanded={open}
            className="flex items-center gap-2"
          >

            <StudentAvatar
              name={user?.name}
              className="h-9 w-9 shrink-0"
            />

            <span className="hidden text-sm font-medium sm:block">
              {user?.name}
            </span>

            <ChevronDown
              size={16}
              className="text-muted"
            />

          </button>

          {open && (

            <div className="absolute right-0 top-12 w-52 rounded-xl border border-border bg-surface p-2 shadow-lg">

              <Link
                to="/student/profile"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-lg p-3 text-sm hover:bg-background"
              >
                <UserRound size={17} />
                My Profile
              </Link>

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center gap-3 rounded-lg p-3 text-sm text-danger hover:bg-danger/10 disabled:opacity-50"
              >
                <LogOut size={17} />

                {loggingOut
                  ? "Logging out..."
                  : "Logout"}

              </button>

            </div>

          )}

        </div>

      </div>

    </header>
  );
}