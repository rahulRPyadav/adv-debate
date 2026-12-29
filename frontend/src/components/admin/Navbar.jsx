import { useState } from "react";

import {
  Menu,
  ChevronDown,
  LogOut,
  Settings,
} from "lucide-react";

import {
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";

import toast from "react-hot-toast";
import useAuth from "../../hooks/useAuth";
import NotificationBell from "../notifications/NotificationBell";
import ThemeToggle from "../common/ThemeToggle";
import GlobalSearch from "../common/GlobalSearch";

export default function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [dropdownOpen, setDropdownOpen] = useState(false);

  const currentPage = location.pathname
    .split("/")
    .filter(Boolean)
    .pop();

  const pageTitle = currentPage
    ? currentPage.charAt(0).toUpperCase() + currentPage.slice(1)
    : "Dashboard";

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      navigate("/login", { replace: true });
    } catch {
      toast.error("Logout failed");
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-17 items-center justify-between border-b border-border bg-surface px-4 sm:px-7">

      <div className="flex min-w-0 items-center gap-3">

        <button
          onClick={onMenuClick}
          aria-label="Open sidebar"
          className="shrink-0 rounded-lg p-2 hover:bg-background lg:hidden"
        >
          <Menu size={22} />
        </button>

        <h2 className="truncate text-base font-semibold">
          {pageTitle}
        </h2>

      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">

        {/* Global Search */}
        <GlobalSearch role="admin" />

        {/* Dark Mode Toggle */}
        <ThemeToggle />

        <NotificationBell
          role="admin"
          onOpen={() => setDropdownOpen(false)}
        />

        <div className="relative">

          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            aria-label="Account menu"
            aria-expanded={dropdownOpen}
            className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-background"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f8eee7] font-semibold text-primary">
              {user?.name?.charAt(0).toUpperCase() || "A"}
            </div>

            <span className="hidden text-sm font-medium sm:block">
              {user?.name}
            </span>

            <ChevronDown size={15} className="text-muted" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-3 w-56 rounded-xl border border-border bg-surface p-2 shadow-lg">

              <div className="border-b border-border px-3 py-3">
                <p className="text-sm font-semibold">
                  {user?.name}
                </p>

                <p className="break-all text-xs text-muted">
                  {user?.email}
                </p>
              </div>

              <Link
                to="/admin/settings"
                onClick={() => setDropdownOpen(false)}
                className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm hover:bg-background"
              >
                <Settings size={17} />
                Account settings
              </Link>

              <button
                onClick={handleLogout}
                className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-danger hover:bg-red-50"
              >
                <LogOut size={17} />
                Logout
              </button>

            </div>
          )}

        </div>

      </div>
    </header>
  );
}