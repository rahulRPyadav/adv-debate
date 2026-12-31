
import { useEffect } from "react";
import { NavLink } from "react-router-dom";

import {
  MessagesSquare,
  LayoutDashboard,
  Users,
  MessageCircle,
  Shuffle,
  CalendarDays,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  Trophy,
  ChartColumn,
  FileText,
  Bell,
  Settings,
  X,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";

// ==========================================
// SIDEBAR MENU
// ==========================================

const menuItems = [
  { name: "Dashboard", path: "dashboard", icon: LayoutDashboard },
  { name: "Students", path: "students", icon: Users },
  { name: "Debates", path: "debates", icon: MessageCircle },
  { name: "Calendar", path: "calendar", icon: CalendarDays },
  { name: "Topic Library", path: "topics", icon: BookOpen },
  { name: "Team Generator", path: "teams", icon: Shuffle },
  { name: "Attendance", path: "attendance", icon: CalendarCheck },
  { name: "Evaluation", path: "evaluation", icon: ClipboardCheck },
  { name: "Results", path: "results", icon: Trophy },
  { name: "Analytics", path: "analytics", icon: ChartColumn },
  { name: "Reports", path: "reports", icon: FileText },
  { name: "Notifications", path: "notifications", icon: Bell },
  { name: "Settings", path: "settings", icon: Settings },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();

  // Close mobile sidebar using Escape

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };

  }, [isOpen, onClose]);

  return (
    <>

      {/* Mobile Overlay */}

      {isOpen && (

        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />

      )}

      {/* ==========================================
          MAIN SIDEBAR
      ========================================== */}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-300 ${
          isOpen
            ? "translate-x-0"
            : "-translate-x-full"
        } lg:translate-x-0`}
      >

        {/* ==========================================
            BRAND
        ========================================== */}

        <div className="flex shrink-0 items-center gap-3 border-b border-border px-5 py-6">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">

            <MessagesSquare size={23} />

          </div>

          <div className="min-w-0 flex-1">

            <h1 className="truncate text-base font-bold text-heading">

              RP DebateHub

            </h1>

            <p className="mt-0.5 text-xs text-muted">

              Admin workspace

            </p>

          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="shrink-0 rounded-lg p-1.5 text-muted transition hover:bg-background hover:text-heading lg:hidden"
          >

            <X size={20} />

          </button>

        </div>

        {/* ==========================================
            NAVIGATION
        ========================================== */}

        <nav
          aria-label="Admin navigation"
          className="min-h-0 flex-1 overflow-y-auto px-3 py-5"
        >

          <p className="mb-3 px-3 text-[10px] font-bold tracking-widest text-muted">

            WORKSPACE

          </p>

          <div className="space-y-1">

            {menuItems.map(
              ({ name, path, icon: Icon }) => (

                <NavLink
                  key={path}
                  to={`/admin/${path}`}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                      isActive
                        ? "bg-primary-soft text-primary"
                        : "text-muted hover:bg-background hover:text-heading"
                    }`
                  }
                >

                  <Icon
                    size={19}
                    className="shrink-0"
                  />

                  <span className="min-w-0 truncate">

                    {name}

                  </span>

                </NavLink>

              )
            )}

          </div>

        </nav>

        {/* ==========================================
            ADMIN PROFILE FOOTER
        ========================================== */}

        <div className="flex shrink-0 items-center gap-3 border-t border-border bg-surface px-5 py-4">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">

            {user?.name?.charAt(0).toUpperCase() || "A"}

          </div>

          <div className="min-w-0 flex-1">

            <p className="truncate text-sm font-semibold text-heading">

              {user?.name}

            </p>

            <p className="mt-0.5 text-xs text-muted">

              Admin account

            </p>

          </div>

        </div>

      </aside>

    </>
  );
}
