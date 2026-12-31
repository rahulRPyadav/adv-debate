import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  MessagesSquare,
  CalendarDays,
  Users,
  ClipboardCheck,
  ChartNoAxesCombined,
  Trophy,
  MessageSquare,
  Medal,
  Award,
  UserRound,
  Bell,
  X,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";
import { StudentAvatar } from "./StudentPhoto";

const menuItems = [
  { name: "Dashboard", path: "dashboard", icon: LayoutDashboard },
  { name: "My Debates", path: "debates", icon: MessagesSquare },
  { name: "Calendar", path: "calendar", icon: CalendarDays },
  { name: "My Team", path: "teams", icon: Users },
  { name: "Attendance", path: "attendance", icon: ClipboardCheck },
  { name: "My Performance", path: "performance", icon: ChartNoAxesCombined },
  { name: "My Results", path: "results", icon: Trophy },
  { name: "Feedback", path: "feedback", icon: MessageSquare },
  { name: "Leaderboard", path: "leaderboard", icon: Medal },
  { name: "My Achievements", path: "achievements", icon: Award },
  { name: "Notifications", path: "notifications", icon: Bell },
  { name: "My Profile", path: "profile", icon: UserRound },
];

export default function StudentSidebar({
  isOpen,
  onClose,
}) {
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
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >

        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-border p-5">

          <div className="rounded-xl bg-primary p-2.5 text-white">
            <MessagesSquare size={24} />
          </div>

          <div className="flex-1">

            <h1 className="font-bold">
              RP DebateHub
            </h1>

            <p className="text-xs text-muted">
              Student Portal
            </p>

          </div>

          <button
            onClick={onClose}
            aria-label="Close menu"
            className="text-muted lg:hidden"
          >
            <X size={20} />
          </button>

        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">

          <p className="px-3 pb-3 pt-4 text-[10px] font-semibold tracking-widest text-muted">
            WORKSPACE
          </p>

          {menuItems.map(({ name, path, icon: Icon }) => (

            <NavLink
              key={path}
              to={`/student/${path}`}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                  isActive
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-muted hover:bg-background hover:text-heading"
                }`
              }
            >

              <Icon size={19} />

              {name}

            </NavLink>

          ))}

        </nav>

        {/* Student Profile */}
        {/* <div className="flex items-center gap-3 border-t border-border p-4">

          <StudentAvatar
            name={user?.name}
            className="h-10 w-10 shrink-0"
          />

          <div className="min-w-0">

            <p className="truncate text-sm font-semibold">
              {user?.name}
            </p>

            <p className="text-xs text-muted">
              Student Account
            </p>

          </div>

        </div> */}

      </aside>

    </>
  );
}