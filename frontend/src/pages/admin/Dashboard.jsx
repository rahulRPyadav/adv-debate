import { Link } from "react-router-dom";

import {
  Users,
  MessagesSquare,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardCheck,
  ClipboardList,
  Plus,
  Shuffle,
  ArrowRight,
  RefreshCw,
  Trophy,
  Clock,
  UserPlus,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import useAuth from "../../hooks/useAuth";
import useStudentData from "../../hooks/useStudentData";

import StatCard from "../../components/admin/StatCard";
import DashboardCustomizer from "../../components/common/DashboardCustomizer";

import {
  Card,
  DataState,
  EmptyState,
  StatusBadge,
  formatDate,
  formatTime,
} from "../../components/student/PortalUI";

import {
  getAdminDashboard,
} from "../../services/dashboardService";

// ==========================================
// QUICK ACTIONS
// ==========================================

const quickActions = [
  {
    title: "Create Debate",
    description: "Schedule a new debate",
    path: "/admin/debates",
    icon: Plus,
  },
  {
    title: "Add Student",
    description: "Manage student accounts",
    path: "/admin/students",
    icon: UserPlus,
  },
  {
    title: "Generate Teams",
    description: "Create balanced teams",
    path: "/admin/teams",
    icon: Shuffle,
  },
  {
    title: "Mark Attendance",
    description: "Manage participation",
    path: "/admin/attendance",
    icon: ClipboardCheck,
  },
];

const statClass =
  "col-span-1 md:col-span-2 xl:col-span-4 2xl:col-span-2";

const tooltipStyle = {
  backgroundColor: "var(--color-surface)",
  color: "var(--color-heading)",
  borderRadius: "12px",
  border: "1px solid var(--color-border)",
  fontSize: "12px",
};

// ==========================================
// DEBATE LIST ITEM
// ==========================================

function DebateItem({ debate }) {
  return (
    <div className="flex items-start gap-3 border-b border-border py-4 last:border-b-0">

      <div className="hidden shrink-0 rounded-xl bg-primary/10 p-3 text-primary sm:block">
        <MessagesSquare size={20} />
      </div>

      <div className="min-w-0 flex-1">

        <h3 className="break-words text-sm font-semibold">
          {debate.topic}
        </h3>

        <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">

          <span className="flex items-center gap-1.5">
            <CalendarDays size={14} />
            {formatDate(debate.date)}
          </span>

          <span className="flex items-center gap-1.5">
            <Clock size={14} />
            {formatTime(debate.time)}
          </span>

          <span className="flex items-center gap-1.5">
            <Users size={14} />
            {debate.totalParticipants}
          </span>

        </div>

      </div>

      <StatusBadge status={debate.status} />

    </div>
  );
}

// ==========================================
// DEBATE ACTIVITY WIDGET
// ==========================================

function DebateActivity({ data }) {
  return (
    <Card className="min-w-0">

      <h2 className="text-lg font-semibold">
        Debate Activity
      </h2>

      <p className="mt-1 text-xs text-muted">
        Scheduled and completed debates over the last 7 days
      </p>

      <div className="mt-6 h-72 w-full">

        <ResponsiveContainer width="100%" height="100%">

          <BarChart data={data.weeklyActivity}>

            <CartesianGrid
              strokeDasharray="4 4"
              vertical={false}
              stroke="var(--color-border)"
            />

            <XAxis
              dataKey="label"
              tick={{
                fontSize: 11,
                fill: "var(--color-muted)",
              }}
              axisLine={false}
              tickLine={false}
            />

            <YAxis
              allowDecimals={false}
              tick={{
                fontSize: 11,
                fill: "var(--color-muted)",
              }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip
              cursor={{
                fill: "var(--color-background)",
              }}
              contentStyle={tooltipStyle}
              labelStyle={{
                color: "var(--color-heading)",
              }}
            />

            <Legend />

            <Bar
              dataKey="scheduled"
              name="Scheduled"
              fill="var(--color-primary)"
              fillOpacity={0.45}
              radius={[5, 5, 0, 0]}
              maxBarSize={28}
            />

            <Bar
              dataKey="completed"
              name="Completed"
              fill="var(--color-primary)"
              radius={[5, 5, 0, 0]}
              maxBarSize={28}
            />

          </BarChart>

        </ResponsiveContainer>

      </div>

    </Card>
  );
}

// ==========================================
// ATTENDANCE OVERVIEW WIDGET
// ==========================================

function AttendanceOverview({ data }) {
  const overview = data.overview;

  const attendanceChartData = [
    {
      name: "Present",
      value: data.attendance.totalPresent,
      color: "#16a34a",
    },
    {
      name: "Absent",
      value: data.attendance.totalAbsent,
      color: "#dc2626",
    },
  ];

  return (
    <Card className="min-w-0">

      <h2 className="text-lg font-semibold">
        Attendance Overview
      </h2>

      <p className="mt-1 text-xs text-muted">
        All marked attendance records
      </p>

      <div className="relative mt-4 h-56">

        {data.attendance.totalMarked > 0 ? (

          <ResponsiveContainer
            width="100%"
            height="100%"
          >

            <PieChart>

              <Pie
                data={attendanceChartData}
                dataKey="value"
                nameKey="name"
                innerRadius={65}
                outerRadius={90}
                stroke="none"
                paddingAngle={2}
              >

                {attendanceChartData.map((item) => (
                  <Cell
                    key={item.name}
                    fill={item.color}
                  />
                ))}

              </Pie>

              <Tooltip contentStyle={tooltipStyle} />

            </PieChart>

          </ResponsiveContainer>

        ) : (

          <div className="flex h-full items-center justify-center">

            <div className="h-44 w-44 rounded-full border-[24px] border-border" />

          </div>

        )}

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

          <p className="text-2xl font-bold">

            {overview.attendanceRate == null
              ? "—"
              : `${overview.attendanceRate}%`}

          </p>

          <p className="text-xs text-muted">
            Attendance
          </p>

        </div>

      </div>

      <div className="grid grid-cols-2 gap-3">

        <div className="rounded-xl bg-green-50 p-3">

          <p className="text-xs text-success">
            Present
          </p>

          <p className="mt-1 text-xl font-bold text-success">
            {data.attendance.totalPresent}
          </p>

        </div>

        <div className="rounded-xl bg-red-50 p-3">

          <p className="text-xs text-danger">
            Absent
          </p>

          <p className="mt-1 text-xl font-bold text-danger">
            {data.attendance.totalAbsent}
          </p>

        </div>

      </div>

    </Card>
  );
}

// ==========================================
// TODAY'S SCHEDULE WIDGET
// ==========================================

function TodaySchedule({ data }) {
  return (
    <Card>

      <div className="flex items-center justify-between gap-3">

        <h2 className="text-lg font-semibold">
          Today's Schedule
        </h2>

        <Link
          to="/admin/debates"
          className="text-xs font-medium text-primary"
        >
          View All
        </Link>

      </div>

      {data.todaySchedule.length ? (

        <div className="mt-3">

          {data.todaySchedule.map((debate) => (
            <DebateItem
              key={debate._id}
              debate={debate}
            />
          ))}

        </div>

      ) : (

        <div className="mt-4">

          <EmptyState
            title="No Debates Today"
            description="Today's scheduled debates will appear here."
          />

        </div>

      )}

    </Card>
  );
}

// ==========================================
// PENDING TASKS WIDGET
// ==========================================

function PendingTasks({ data }) {
  const tasks = [
    {
      title: "Teams to Generate",
      value: data.pendingTasks.pendingTeams,
      icon: Shuffle,
      path: "/admin/teams",
    },
    {
      title: "Attendance to Mark",
      value: data.pendingTasks.pendingAttendance,
      icon: ClipboardCheck,
      path: "/admin/attendance",
    },
    {
      title: "Pending Evaluations",
      value: data.pendingTasks.pendingEvaluations,
      icon: ClipboardList,
      path: "/admin/evaluation",
    },
    {
      title: "Results Ready to Publish",
      value: data.pendingTasks.pendingResults,
      icon: Trophy,
      path: "/admin/results",
    },
  ];

  return (
    <Card>

      <h2 className="text-lg font-semibold">
        Pending Tasks
      </h2>

      <p className="mt-1 text-xs text-muted">
        Actions requiring your attention
      </p>

      <div className="mt-4 space-y-3">

        {tasks.map(({ title, value, icon: Icon, path }) => (

          <Link
            key={path}
            to={path}
            className="flex items-center gap-3 rounded-xl border border-border p-3 transition hover:border-primary"
          >

            <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
              <Icon size={20} />
            </div>

            <p className="flex-1 text-sm font-medium">
              {title}
            </p>

            <span
              className={`text-lg font-bold ${
                value > 0
                  ? "text-primary"
                  : "text-success"
              }`}
            >
              {value}
            </span>

            <ArrowRight
              size={16}
              className="text-muted"
            />

          </Link>

        ))}

      </div>

    </Card>
  );
}

// ==========================================
// QUICK ACTIONS WIDGET
// ==========================================

function QuickActions() {
  return (
    <section className="space-y-3">

      <h2 className="text-lg font-semibold">
        Quick Actions
      </h2>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

        {quickActions.map(
          ({ title, description, path, icon: Icon }) => (

            <Link
              key={path}
              to={path}
              className="rounded-2xl border border-border bg-surface p-4 transition hover:border-primary"
            >

              <div className="flex items-center justify-between">

                <div className="rounded-xl bg-primary/10 p-3 text-primary">
                  <Icon size={22} />
                </div>

                <ArrowRight
                  size={17}
                  className="text-muted"
                />

              </div>

              <h3 className="mt-4 text-sm font-semibold">
                {title}
              </h3>

              <p className="mt-1 text-xs text-muted">
                {description}
              </p>

            </Link>

          )
        )}

      </div>

    </section>
  );
}

// ==========================================
// RECENT DEBATES WIDGET
// ==========================================

function RecentDebates({ data }) {
  return (
    <Card>

      <div className="flex items-center justify-between">

        <h2 className="text-lg font-semibold">
          Recent Debates
        </h2>

        <Link
          to="/admin/debates"
          className="flex items-center gap-2 text-sm font-medium text-primary"
        >
          View All
          <ArrowRight size={15} />
        </Link>

      </div>

      {data.recentDebates.length ? (

        <div className="mt-3">

          {data.recentDebates.map((debate) => (
            <DebateItem
              key={debate._id}
              debate={debate}
            />
          ))}

        </div>

      ) : (

        <div className="mt-4">

          <EmptyState
            title="No Debates Found"
            description="Create your first debate to get started."
          />

        </div>

      )}

    </Card>
  );
}

// ==========================================
// BUILD DASHBOARD WIDGETS
// ==========================================

function createWidgets(data) {
  if (!data) return [];

  const overview = data.overview;

  const stats = [
    {
      id: "total-students",
      title: "Total Students",
      value: overview.totalStudents,
      icon: Users,
      description: `${overview.activeStudents} active students`,
    },
    {
      id: "total-debates",
      title: "Total Debates",
      value: overview.totalDebates,
      icon: MessagesSquare,
      description: `${overview.completedDebates} completed`,
    },
    {
      id: "today-debates",
      title: "Today's Debates",
      value: overview.todayDebates,
      icon: CalendarDays,
      description: `${overview.todayUpcoming} upcoming · ${overview.todayOngoing} ongoing`,
    },
    {
      id: "average-score",
      title: "Average Score",
      value: overview.averageScore ?? "—",
      icon: ChartNoAxesCombined,
      description: "Published scores / 100",
    },
    {
      id: "attendance-rate",
      title: "Attendance Rate",
      value:
        overview.attendanceRate == null
          ? "—"
          : `${overview.attendanceRate}%`,
      icon: ClipboardCheck,
      description: "Overall attendance",
    },
    {
      id: "pending-evaluations",
      title: "Pending Evaluations",
      value: data.pendingTasks.pendingEvaluations,
      icon: ClipboardList,
      description: "Students awaiting scores",
    },
  ];

  return [

    // Individual statistic cards
    ...stats.map(({ id, ...stat }) => ({
      id,
      title: stat.title,
      className: statClass,
      content: <StatCard {...stat} />,
    })),

    // Debate Activity
    {
      id: "debate-activity",
      title: "Debate Activity",
      className: "col-span-full xl:col-span-8",
      content: <DebateActivity data={data} />,
    },

    // Attendance Overview
    {
      id: "attendance-overview",
      title: "Attendance Overview",
      className: "col-span-full xl:col-span-4",
      content: <AttendanceOverview data={data} />,
    },

    // Today's Schedule
    {
      id: "today-schedule",
      title: "Today's Schedule",
      className: "col-span-full xl:col-span-6",
      content: <TodaySchedule data={data} />,
    },

    // Pending Tasks
    {
      id: "pending-tasks",
      title: "Pending Tasks",
      className: "col-span-full xl:col-span-6",
      content: <PendingTasks data={data} />,
    },

    // Quick Actions
    {
      id: "quick-actions",
      title: "Quick Actions",
      className: "col-span-full",
      content: <QuickActions />,
    },

    // Recent Debates
    {
      id: "recent-debates",
      title: "Recent Debates",
      className: "col-span-full",
      content: <RecentDebates data={data} />,
    },

  ];
}

// ==========================================
// MAIN DASHBOARD
// ==========================================

export default function Dashboard() {
  const { user } = useAuth();

  const state = useStudentData(getAdminDashboard);

  const { data, refresh, loading } = state;

  const widgets = createWidgets(data);

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">

        <div>

          <p className="mb-2 text-xs font-medium text-muted">
            {data?.date ? formatDate(data.date) : ""}
          </p>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">

            Welcome back, {user?.name || "Administrator"}! 👋

          </h1>

          <p className="mt-2 text-sm text-muted">
            Here's what's happening with your debates today.
          </p>

        </div>

        <div className="flex gap-3">

          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            aria-label="Refresh dashboard"
            className="rounded-xl border border-border bg-surface p-3 text-muted transition hover:text-primary disabled:opacity-50"
          >

            <RefreshCw
              size={19}
              className={loading ? "animate-spin" : ""}
            />

          </button>

          <Link
            to="/admin/debates"
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            <Plus size={19} />
            Create Debate
          </Link>

        </div>

      </div>

      <DataState {...state}>

        {data && (
          <>

            {/* Customizable Dashboard */}
            <DashboardCustomizer
              role="admin"
              widgets={widgets}
            />

            {/* Footer */}
            <footer className="border-t border-border py-5 text-center text-xs text-muted">

              © {new Date().getFullYear()} RP DebateHub.
              All rights reserved.

            </footer>

          </>
        )}

      </DataState>

    </div>
  );
}