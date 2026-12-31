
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
  ChevronRight,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import useAuth from "../../hooks/useAuth";
import useStudentData from "../../hooks/useStudentData";

import DashboardCustomizer from "../../components/common/DashboardCustomizer";

import {
  DataState,
  StatusBadge,
  formatDate,
  formatTime,
} from "../../components/student/PortalUI";

import {
  getAdminDashboard,
} from "../../services/dashboardService";

// ==========================================
// CONFIGURATION
// ==========================================

const quickActions = [
  {
    title: "Create Debate",
    path: "/admin/debates",
    icon: Plus,
    primary: true,
  },
  {
    title: "Add Student",
    path: "/admin/students",
    icon: UserPlus,
  },
  {
    title: "Generate Teams",
    path: "/admin/teams",
    icon: Shuffle,
  },
  {
    title: "Mark Attendance",
    path: "/admin/attendance",
    icon: ClipboardCheck,
  },
];

const statClass =
  "col-span-1 md:col-span-2 xl:col-span-2";

const tooltipStyle = {
  backgroundColor: "var(--color-surface)",
  color: "var(--color-heading)",
  borderRadius: "10px",
  border: "1px solid var(--color-border)",
  fontSize: "12px",
};

const panelClass =
  "h-full min-w-0 rounded-2xl border border-border bg-surface p-4";

// ==========================================
// COMPACT STAT CARD
// ==========================================

function CompactStatCard({
  title,
  value,
  icon: Icon,
  description,
}) {
  return (
    <div className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-3.5 transition hover:border-primary/40">

      <div className="flex items-center gap-2">

        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon size={17} />
        </div>

        <p className="text-xs font-medium text-muted">
          {title}
        </p>

      </div>

      <p className="mt-3 text-2xl font-bold tracking-tight text-heading sm:text-3xl">
        {value ?? "—"}
      </p>

      <p className="mt-1 text-[11px] leading-relaxed text-muted">
        {description}
      </p>

    </div>
  );
}

// ==========================================
// SECTION HEADER
// ==========================================

function SectionHeader({ title, path }) {
  return (
    <div className="flex items-center justify-between gap-3">

      <h2 className="text-sm font-semibold text-heading sm:text-base">
        {title}
      </h2>

      {path && (
        <Link
          to={path}
          className="flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          View all
          <ChevronRight size={14} />
        </Link>
      )}

    </div>
  );
}

// ==========================================
// COMPACT EMPTY STATE
// ==========================================

function CompactEmptyState({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="flex min-h-28 flex-col items-center justify-center gap-2 px-3 py-4 text-center">

      <div className="rounded-xl bg-primary-soft p-2.5 text-primary">
        <Icon size={20} />
      </div>

      <p className="text-sm font-medium text-heading">
        {title}
      </p>

      {description && (
        <p className="text-xs text-muted">
          {description}
        </p>
      )}

    </div>
  );
}

// ==========================================
// QUICK ACTIONS
// ==========================================

function QuickActions() {
  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">

      {quickActions.map(
        ({ title, path, icon: Icon, primary }) => (
          <Link
            key={path}
            to={path}
            className={`group flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-3 text-sm font-semibold transition ${
              primary
                ? "border-primary bg-primary text-primary-foreground hover:bg-primary-hover"
                : "border-border bg-surface text-heading hover:border-primary hover:bg-primary-soft"
            }`}
          >

            <Icon
              size={18}
              className={`shrink-0 ${
                primary ? "" : "text-primary"
              }`}
            />

            <span className="min-w-0 flex-1">
              {title}
            </span>

            <ArrowRight
              size={15}
              className="hidden shrink-0 transition-transform group-hover:translate-x-0.5 sm:block"
            />

          </Link>
        )
      )}

    </section>
  );
}

// ==========================================
// DEBATE LIST ITEM
// ==========================================

function DebateItem({ debate }) {
  return (
    <div className="flex items-start gap-2.5 border-b border-border py-3 last:border-b-0">

      <div className="hidden shrink-0 rounded-lg bg-primary-soft p-2 text-primary sm:block">
        <MessagesSquare size={17} />
      </div>

      <div className="min-w-0 flex-1">

        <h3 className="break-words text-sm font-medium text-heading">
          {debate.topic}
        </h3>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">

          <span className="flex items-center gap-1">
            <CalendarDays size={12} />
            {formatDate(debate.date)}
          </span>

          <span className="flex items-center gap-1">
            <Clock size={12} />
            {formatTime(debate.time)}
          </span>

          <span className="flex items-center gap-1">
            <Users size={12} />
            {debate.totalParticipants ?? 0}
          </span>

        </div>

      </div>

      <div className="shrink-0">
        <StatusBadge status={debate.status} />
      </div>

    </div>
  );
}

// ==========================================
// TODAY'S SCHEDULE
// ==========================================

function TodaySchedule({ data }) {
  const debates = data.todaySchedule || [];

  return (
    <section className={panelClass}>

      <SectionHeader
        title="Today's Schedule"
        path="/admin/debates"
      />

      {debates.length > 0 ? (

        <div className="mt-2 max-h-48 overflow-y-auto">

          {debates.map((debate) => (
            <DebateItem
              key={debate._id}
              debate={debate}
            />
          ))}

        </div>

      ) : (

        <CompactEmptyState
          icon={CalendarDays}
          title="No debates today"
          description="Your schedule is clear for today."
        />

      )}

    </section>
  );
}

// ==========================================
// PENDING TASKS
// ==========================================

function PendingTasks({ data }) {
  const pending = data.pendingTasks || {};

  const tasks = [
    {
      title: "Teams to Generate",
      value: pending.pendingTeams,
      icon: Shuffle,
      path: "/admin/teams",
    },
    {
      title: "Attendance to Mark",
      value: pending.pendingAttendance,
      icon: ClipboardCheck,
      path: "/admin/attendance",
    },
    {
      title: "Pending Evaluations",
      value: pending.pendingEvaluations,
      icon: ClipboardList,
      path: "/admin/evaluation",
    },
    {
      title: "Results Ready to Publish",
      value: pending.pendingResults,
      icon: Trophy,
      path: "/admin/results",
    },
  ];

  return (
    <section className={panelClass}>

      <SectionHeader title="Pending Tasks" />

      <div className="mt-2 divide-y divide-border">

        {tasks.map(
          ({ title, value, icon: Icon, path }) => (
            <Link
              key={path}
              to={path}
              className="group flex items-center gap-2.5 rounded-lg px-1 py-2 transition hover:bg-background"
            >

              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Icon size={16} />
              </div>

              <p className="min-w-0 flex-1 text-xs font-medium text-heading sm:text-sm">
                {title}
              </p>

              <span
                className={`rounded-lg px-2.5 py-1 text-sm font-semibold ${
                  value > 0
                    ? "bg-primary-soft text-primary"
                    : value === 0
                      ? "bg-success/10 text-success"
                      : "bg-background text-muted"
                }`}
              >
                {value ?? "—"}
              </span>

              <ChevronRight
                size={15}
                className="shrink-0 text-muted group-hover:text-primary"
              />

            </Link>
          )
        )}

      </div>

    </section>
  );
}

// ==========================================
// DEBATE ACTIVITY CHART
// ==========================================

function DebateActivity({ data }) {
  const activity = data.weeklyActivity || [];

  return (
    <section className={panelClass}>

      <SectionHeader title="Debate Activity" />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">

        <p className="text-xs text-muted">
          Last 7 days
        </p>

        <div className="flex items-center gap-3 text-[11px] text-muted">

          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-primary/45" />
            Scheduled
          </span>

          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
            Completed
          </span>

        </div>

      </div>

      {activity.length > 0 ? (

        <div className="mt-3 h-40 w-full min-w-0">

          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
          >

            <BarChart
              data={activity}
              margin={{
                top: 5,
                right: 5,
                bottom: 0,
                left: 0,
              }}
              barGap={4}
            >

              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                stroke="var(--color-border)"
              />

              <XAxis
                dataKey="label"
                tick={{
                  fontSize: 10,
                  fill: "var(--color-muted)",
                }}
                axisLine={false}
                tickLine={false}
                tickMargin={8}
              />

              <YAxis
                width={28}
                allowDecimals={false}
                tickCount={4}
                tick={{
                  fontSize: 10,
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
                itemStyle={{
                  color: "var(--color-heading)",
                }}
              />

              <Bar
                dataKey="scheduled"
                name="Scheduled"
                fill="var(--color-primary)"
                fillOpacity={0.45}
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
                isAnimationActive={false}
              />

              <Bar
                dataKey="completed"
                name="Completed"
                fill="var(--color-primary)"
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
                isAnimationActive={false}
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

      ) : (

        <CompactEmptyState
          icon={ChartNoAxesCombined}
          title="No activity yet"
        />

      )}

    </section>
  );
}

// ==========================================
// ATTENDANCE OVERVIEW
// ==========================================

function AttendanceOverview({ data }) {
  const attendance = data.attendance || {};
  const overview = data.overview || {};

  const present = attendance.totalPresent ?? 0;
  const absent = attendance.totalAbsent ?? 0;
  const marked = attendance.totalMarked ?? 0;

  const total = present + absent;

  const presentPercentage =
    total > 0 ? (present / total) * 100 : 0;

  const absentPercentage =
    total > 0 ? (absent / total) * 100 : 0;

  return (
    <section className={panelClass}>

      <SectionHeader
        title="Attendance Overview"
        path="/admin/attendance"
      />

      <div className="mt-4 flex items-end justify-between gap-3">

        <div>

          <p className="text-3xl font-bold tracking-tight text-heading">

            {overview.attendanceRate == null
              ? "—"
              : `${overview.attendanceRate}%`}

          </p>

          <p className="mt-1 text-xs text-muted">
            Overall attendance
          </p>

        </div>

        <p className="text-xs text-muted">
          {marked} records
        </p>

      </div>

      <div
        role="img"
        aria-label={`${present} present and ${absent} absent`}
        className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-border"
      >

        {total > 0 && (
          <>
            <div
              className="bg-success transition-all duration-300"
              style={{
                width: `${presentPercentage}%`,
              }}
            />

            <div
              className="bg-danger transition-all duration-300"
              style={{
                width: `${absentPercentage}%`,
              }}
            />
          </>
        )}

      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">

        <div className="rounded-xl bg-success/10 p-3">

          <div className="flex items-center gap-1.5">

            <span className="h-2 w-2 rounded-full bg-success" />

            <p className="text-xs font-medium text-success">
              Present
            </p>

          </div>

          <p className="mt-1 text-xl font-bold text-success">
            {present}
          </p>

        </div>

        <div className="rounded-xl bg-danger/10 p-3">

          <div className="flex items-center gap-1.5">

            <span className="h-2 w-2 rounded-full bg-danger" />

            <p className="text-xs font-medium text-danger">
              Absent
            </p>

          </div>

          <p className="mt-1 text-xl font-bold text-danger">
            {absent}
          </p>

        </div>

      </div>

    </section>
  );
}

// ==========================================
// RECENT DEBATES
// ==========================================

function RecentDebates({ data }) {
  const debates = data.recentDebates || [];

  return (
    <section className={panelClass}>

      <SectionHeader
        title="Recent Debates"
        path="/admin/debates"
      />

      {debates.length > 0 ? (

        <div className="mt-2">

          {debates.slice(0, 3).map((debate) => (
            <DebateItem
              key={debate._id}
              debate={debate}
            />
          ))}

        </div>

      ) : (

        <CompactEmptyState
          icon={MessagesSquare}
          title="No debates yet"
          description="Create your first debate to get started."
        />

      )}

    </section>
  );
}

// ==========================================
// DASHBOARD WIDGETS
// ==========================================

function createWidgets(data) {
  if (!data) return [];

  const overview = data.overview || {};
  const pending = data.pendingTasks || {};

  const stats = [
    {
      id: "total-students",
      title: "Total Students",
      value: overview.totalStudents,
      icon: Users,
      description: `${overview.activeStudents ?? "—"} active students`,
    },
    {
      id: "total-debates",
      title: "Total Debates",
      value: overview.totalDebates,
      icon: MessagesSquare,
      description: `${overview.completedDebates ?? "—"} completed`,
    },
    {
      id: "today-debates",
      title: "Today's Debates",
      value: overview.todayDebates,
      icon: CalendarDays,
      description: `${overview.todayUpcoming ?? "—"} upcoming · ${overview.todayOngoing ?? "—"} ongoing`,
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
      value: pending.pendingEvaluations,
      icon: ClipboardList,
      description: "Students awaiting scores",
    },
  ];

  return [

    // Statistics
    ...stats.map(({ id, ...stat }) => ({
      id,
      title: stat.title,
      className: statClass,
      content: <CompactStatCard {...stat} />,
    })),

    // Quick Actions
    {
      id: "quick-actions",
      title: "Quick Actions",
      className: "col-span-full",
      content: <QuickActions />,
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

    // Debate Activity
    {
      id: "debate-activity",
      title: "Debate Activity",
      className: "col-span-full xl:col-span-7",
      content: <DebateActivity data={data} />,
    },

    // Attendance Overview
    {
      id: "attendance-overview",
      title: "Attendance Overview",
      className: "col-span-full xl:col-span-5",
      content: <AttendanceOverview data={data} />,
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
// MAIN ADMIN DASHBOARD
// ==========================================

export default function Dashboard() {
  const { user } = useAuth();

  const state = useStudentData(getAdminDashboard);

  const { data, refresh, loading } = state;

  const widgets = createWidgets(data);

  return (
    <div className="w-full min-w-0 space-y-4">

      {/* Compact Dashboard Header */}
      <header className="flex items-center justify-between gap-3">

        <div className="min-w-0">

          <h1 className="text-xl font-bold tracking-tight text-heading sm:text-2xl">

            Welcome back, {user?.name || "Administrator"}! 👋

          </h1>

          {data?.date && (

            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">

              <CalendarDays size={13} />

              {formatDate(data.date)}

            </p>

          )}

        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          aria-label="Refresh dashboard"
          title="Refresh dashboard"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted transition hover:border-primary hover:text-primary disabled:opacity-50"
        >

          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />

        </button>

      </header>

      {/* Customizable Dashboard */}
      <DataState {...state}>

        {data && (

          <DashboardCustomizer
            role="admin"
            widgets={widgets}
          />

        )}

      </DataState>

    </div>
  );
}
