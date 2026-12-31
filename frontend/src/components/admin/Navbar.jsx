
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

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
import KeyboardShortcuts from "../common/KeyboardShortcuts";

// ==========================================
// PAGE TITLES
// ==========================================

const titles = {
  dashboard: "Dashboard",
  students: "Students",
  debates: "Debates",
  calendar: "Calendar",
  topics: "Topic Library",
  teams: "Team Generator",
  attendance: "Attendance",
  evaluation: "Evaluation",
  results: "Results",
  analytics: "Analytics",
  reports: "Reports",
  notifications: "Notifications",
  settings: "Settings",
};

export default function Navbar({ onMenuClick }) {
  const { user, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const accountMenuRef = useRef(null);

  const currentPage = location.pathname
    .split("/")
    .filter(Boolean)[1];

  const pageTitle =
    titles[currentPage] || "Dashboard";

  // ==========================================
  // ACCOUNT DROPDOWN
  // ==========================================

  const closeAccountMenu = useCallback(() => {
    setDropdownOpen(false);
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;

    const handleOutsideClick = (event) => {
      if (
        !accountMenuRef.current?.contains(event.target)
      ) {
        closeAccountMenu();
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        closeAccountMenu();
      }
    };

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };

  }, [dropdownOpen, closeAccountMenu]);

  // ==========================================
  // KEYBOARD SHORTCUTS
  // ==========================================

  const handleShortcutsOpen = useCallback((value) => {
    setShortcutsOpen(value);

    if (value) {
      setDropdownOpen(false);
    }
  }, []);

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = async () => {
    if (loggingOut) return;

    try {
      setLoggingOut(true);

      await logout();

      closeAccountMenu();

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

      {/* ==========================================
          LEFT SECTION
      ========================================== */}

      <div className="flex min-w-0 items-center gap-3">

        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open sidebar"
          className="shrink-0 text-muted transition hover:text-heading lg:hidden"
        >

          <Menu size={24} />

        </button>

        <h2 className="truncate text-sm font-semibold text-heading sm:text-base">

          {pageTitle}

        </h2>

      </div>

      {/* ==========================================
          RIGHT SECTION
      ========================================== */}

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">

        {/* Global Search */}

        <GlobalSearch role="admin" />

        {/* Theme Toggle */}

        <ThemeToggle />

        {/* Notifications */}

        <NotificationBell
          role="admin"
          onOpen={closeAccountMenu}
        />

        {/* ==========================================
            ADMIN ACCOUNT
        ========================================== */}

        <div
          ref={accountMenuRef}
          className="relative"
        >

          <button
            type="button"
            onClick={() =>
              setDropdownOpen((previous) => !previous)
            }
            aria-label="Account menu"
            aria-expanded={dropdownOpen}
            className="flex items-center gap-2 rounded-xl p-1 transition hover:bg-background"
          >

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">

              {user?.name?.charAt(0).toUpperCase() || "A"}

            </div>

            <span className="hidden text-sm font-medium text-heading sm:block">

              {user?.name}

            </span>

            <ChevronDown
              size={16}
              className={`text-muted transition-transform duration-200 ${
                dropdownOpen ? "rotate-180" : ""
              }`}
            />

          </button>

          {/* ==========================================
              ACCOUNT DROPDOWN
          ========================================== */}

          {dropdownOpen && (

            <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-border bg-surface p-2 shadow-lg">

              {/* Settings */}

              <Link
                to="/admin/settings"
                onClick={closeAccountMenu}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-heading transition hover:bg-background"
              >

                <Settings
                  size={18}
                  className="text-muted"
                />

                Settings

              </Link>

              <div className="my-1 border-t border-border" />

              {/* Logout */}

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-danger transition hover:bg-danger/10 disabled:opacity-50"
              >

                <LogOut size={18} />

                {loggingOut
                  ? "Logging out..."
                  : "Logout"}

              </button>

            </div>

          )}

        </div>

      </div>

      {/* Global Keyboard Shortcuts Controller */}

      <KeyboardShortcuts
        role="admin"
        open={shortcutsOpen}
        onOpenChange={handleShortcutsOpen}
        onNavigate={closeAccountMenu}
      />

    </header>
  );
}
