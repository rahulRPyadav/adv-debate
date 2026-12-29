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

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-white transition-transform duration-300
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0`}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-border px-5 py-6">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
            <MessagesSquare size={23} />
          </div>

          <div>
            <h1 className="text-base font-bold">
              RP DebateHub
            </h1>

            <p className="text-xs text-muted">
              Admin workspace
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="ml-auto lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-3 px-3 text-[10px] font-bold tracking-widest text-muted">
            WORKSPACE
          </p>

          <div className="space-y-1">
            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={`/admin/${item.path}`}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                    isActive
                      ? "bg-[#f8eee7] text-primary"
                      : "text-muted hover:bg-background hover:text-heading"
                  }`
                }
              >
                <item.icon size={19} />
                {item.name}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* User Profile */}
        <div className="flex items-center gap-3 border-t border-border p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f8eee7] font-semibold text-primary">
            {user?.name?.charAt(0).toUpperCase() || "A"}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {user?.name}
            </p>

            <p className="text-xs text-muted">
              Admin account
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}