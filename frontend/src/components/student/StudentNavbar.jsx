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

const titles = {
  dashboard: "Dashboard",
  debates: "My Debates",
  teams: "My Team",
  attendance: "Attendance",
  performance: "My Performance",
  results: "My Results",
  feedback: "Feedback",
  leaderboard: "Leaderboard",
  profile: "My Profile",
  notifications: "Notifications",
};

export default function StudentNavbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const page = location.pathname.split("/").pop();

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
    <header className="sticky top-0 z-30 flex h-17 items-center justify-between border-b border-border bg-white px-4 sm:px-6">

      <div className="flex items-center gap-3">

        <button
          onClick={onMenuClick}
          aria-label="Open menu"
          className="text-muted lg:hidden"
        >
          <Menu size={24} />
        </button>

        <h2 className="text-sm font-semibold sm:text-base">
          {titles[page] || "Student Portal"}
        </h2>

      </div>

      <div className="flex items-center gap-3">
        <NotificationBell role="student" onOpen={() => setOpen(false)} />
        <div className="relative">

          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="flex items-center gap-2"
          >

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f8eee7] font-bold text-primary">
              {user?.name?.charAt(0) || "S"}
            </div>

            <span className="hidden text-sm font-medium sm:block">
              {user?.name}
            </span>

            <ChevronDown size={16} className="text-muted" />

          </button>

          {open && (
            <div className="absolute right-0 top-12 w-52 rounded-xl border border-border bg-white p-2 shadow-lg">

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
                className="flex w-full items-center gap-3 rounded-lg p-3 text-sm text-danger hover:bg-red-50 disabled:opacity-50"
              >
                <LogOut size={17} />
                {loggingOut ? "Logging out..." : "Logout"}
              </button>

            </div>
          )}

        </div>
      </div>

    </header>
  );
}
