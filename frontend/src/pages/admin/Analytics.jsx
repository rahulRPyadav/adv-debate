
import { useEffect, useRef, useState } from "react";

import {
  ChartNoAxesCombined,
  Users,
  UserCheck,
  MessagesSquare,
  RefreshCw,
  LoaderCircle,
  TrendingUp,
  Target,
  Award,
  Inbox,
  LayoutDashboard,
  ChevronRight,
  CalendarDays,
} from "lucide-react";

import {
  PerformanceTrend,
  SkillAnalysis,
  AttendanceChart,
  StudentComparison,
} from "../../components/analytics/AnalyticsCharts";

import StudentPerformance, {
  ImprovementValue,
} from "../../components/analytics/StudentPerformance";

import StudentAnalytics from
  "../../components/analytics/StudentAnalytics";

import {
  getAnalytics,
} from "../../services/analyticsService";

// ==========================================
// ANALYTICS TABS
// ==========================================

const tabs = [
  {
    id: "overview",
    title: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "skills",
    title: "Skills & Attendance",
    icon: Target,
  },
  {
    id: "students",
    title: "Students",
    icon: Users,
  },
];

// ==========================================
// COMPACT STAT CARD
// ==========================================

function CompactStat({
  title,
  value,
  icon: Icon,
  description,
}) {
  return (
    <div className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-3.5 sm:p-4">

      <div className="flex items-center gap-2.5">

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">

          <Icon size={18} />

        </div>

        <p className="text-xs font-medium text-muted sm:text-sm">
          {title}
        </p>

      </div>

      <p className="mt-3 text-2xl font-bold tracking-tight text-heading sm:text-3xl">
        {value ?? "—"}
      </p>

      <p className="mt-1 text-[11px] text-muted sm:text-xs">
        {description}
      </p>

    </div>
  );
}

// ==========================================
// OVERVIEW STATISTICS
// ==========================================

function OverviewStatistics({ overview }) {
  const stats = [
    {
      title: "Average Score",
      value: overview.averageScore ?? "—",
      icon: ChartNoAxesCombined,
      description: "Average out of 100",
    },
    {
      title: "Attendance Rate",
      value:
        overview.attendanceRate == null
          ? "—"
          : `${overview.attendanceRate}%`,
      icon: UserCheck,
      description: "Marked attendance records",
    },
    {
      title: "Completed Debates",
      value: overview.completedDebates,
      icon: MessagesSquare,
      description: "Selected period",
    },
    {
      title: "Evaluated Students",
      value: overview.evaluatedStudents,
      icon: Users,
      description: `${overview.totalEvaluations ?? "—"} evaluations`,
    },
  ];

  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">

      {stats.map((stat) => (

        <CompactStat
          key={stat.title}
          {...stat}
        />

      ))}

    </section>
  );
}

// ==========================================
// TAB NAVIGATION
// ==========================================

function AnalyticsTabs({
  activeTab,
  onChange,
}) {
  return (
    <nav
      aria-label="Analytics sections"
      className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1.5"
    >

      {tabs.map(({ id, title, icon: Icon }) => {

        const active = activeTab === id;

        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(id)}
            className={`flex min-w-0 flex-1 items-center justify-center gap-2 rounded-lg px-2.5 py-2.5 text-xs font-medium transition sm:px-4 sm:text-sm ${
              active
                ? "bg-primary-soft text-primary"
                : "text-muted hover:bg-background hover:text-heading"
            }`}
          >

            <Icon
              size={17}
              className="shrink-0"
            />

            <span>
              {title}
            </span>

          </button>
        );
      })}

    </nav>
  );
}

// ==========================================
// SKILL INSIGHT CARD
// ==========================================

function SkillInsight({
  title,
  skill,
  icon: Icon,
  positive = false,
}) {
  const colorClass = positive
    ? "text-success"
    : "text-primary";

  const backgroundClass = positive
    ? "bg-success/10"
    : "bg-primary-soft";

  return (
    <article className="min-w-0 rounded-2xl border border-border bg-surface p-4">

      <div className="flex items-center gap-3">

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${backgroundClass} ${colorClass}`}
        >

          <Icon size={21} />

        </div>

        <div className="min-w-0 flex-1">

          <p className="text-xs text-muted">
            {title}
          </p>

          <h3 className="mt-1 break-words text-sm font-semibold text-heading">
            {skill?.name || "—"}
          </h3>

        </div>

        <p
          className={`shrink-0 text-xl font-bold sm:text-2xl ${colorClass}`}
        >

          {skill?.percentage == null
            ? "—"
            : `${skill.percentage}%`}

        </p>

      </div>

    </article>
  );
}

// ==========================================
// OVERVIEW TAB
// ==========================================

function OverviewTab({ data }) {
  return (
    <section className="space-y-4">

      {/* Monthly Performance Trend */}
      <div className="min-w-0">

        <PerformanceTrend
          data={data.monthlyTrend || []}
        />

      </div>

      {/* Strongest and Weakest Skills */}
      <div className="grid gap-3 sm:grid-cols-2">

        <SkillInsight
          title="Strongest Skill"
          skill={data.strongestSkill}
          icon={Award}
          positive
        />

        <SkillInsight
          title="Needs Improvement"
          skill={data.weakestSkill}
          icon={Target}
        />

      </div>

    </section>
  );
}

// ==========================================
// SKILLS AND ATTENDANCE TAB
// ==========================================

function SkillsTab({ data }) {
  return (
    <section className="space-y-4">

      <div className="grid items-start gap-4 xl:grid-cols-2">

        <div className="min-w-0">

          <SkillAnalysis
            data={data.skillAnalysis}
          />

        </div>

        <div className="min-w-0">

          <AttendanceChart
            data={data.attendance}
          />

        </div>

      </div>

      <div className="grid gap-3 sm:grid-cols-2">

        <SkillInsight
          title="Strongest Skill"
          skill={data.strongestSkill}
          icon={Award}
          positive
        />

        <SkillInsight
          title="Needs Improvement"
          skill={data.weakestSkill}
          icon={Target}
        />

      </div>

    </section>
  );
}

// ==========================================
// MOST IMPROVED STUDENTS
// ==========================================

function MostImprovedStudents({
  students,
  onView,
}) {
  return (
    <article className="h-full min-w-0 rounded-2xl border border-border bg-surface p-4">

      <div className="flex items-center gap-2.5">

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">

          <TrendingUp size={19} />

        </div>

        <div>

          <h2 className="text-sm font-semibold text-heading sm:text-base">
            Most Improved Students
          </h2>

          <p className="mt-0.5 text-xs text-muted">
            Growth between first and latest evaluation
          </p>

        </div>

      </div>

      {students.length === 0 ? (

        <div className="flex min-h-36 flex-col items-center justify-center px-3 text-center">

          <Inbox
            size={27}
            className="text-muted"
          />

          <p className="mt-2 text-sm text-muted">
            No positive improvement recorded yet.
          </p>

        </div>

      ) : (

        <div className="mt-3 max-h-72 divide-y divide-border overflow-y-auto">

          {students.map((student) => (

            <button
              key={student.student}
              type="button"
              onClick={() => onView(student.student)}
              className="group flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left transition hover:bg-background"
            >

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">

                {student.name?.charAt(0).toUpperCase() || "S"}

              </div>

              <div className="min-w-0 flex-1">

                <p className="truncate text-sm font-medium text-heading">
                  {student.name}
                </p>

                <p className="mt-1 text-xs text-muted">

                  {student.firstScore}

                  {" → "}

                  {student.latestScore}

                </p>

              </div>

              <ImprovementValue
                value={student.improvement}
              />

              <ChevronRight
                size={16}
                className="shrink-0 text-muted group-hover:text-primary"
              />

            </button>

          ))}

        </div>

      )}

    </article>
  );
}

// ==========================================
// STUDENTS TAB
// ==========================================

function StudentsTab({
  data,
  onViewStudent,
}) {
  return (
    <section className="space-y-4">

      {/* Top Performers and Improvement */}
      <div className="grid items-start gap-4 xl:grid-cols-2">

        <div className="min-w-0">

          <StudentComparison
            data={data.topPerformers || []}
          />

        </div>

        <MostImprovedStudents
          students={data.mostImproved || []}
          onView={onViewStudent}
        />

      </div>

      {/* Detailed Student Performance */}
      <div className="min-w-0">

        <StudentPerformance
          students={data.studentPerformance || []}
          onView={onViewStudent}
        />

      </div>

    </section>
  );
}

// ==========================================
// LOADING STATE
// ==========================================

function LoadingState() {
  return (
    <div
      role="status"
      className="flex min-h-52 flex-col items-center justify-center rounded-2xl border border-border bg-surface"
    >

      <LoaderCircle
        size={28}
        className="animate-spin text-primary"
      />

      <p className="mt-3 text-sm text-muted">
        Loading analytics...
      </p>

    </div>
  );
}

// ==========================================
// ERROR STATE
// ==========================================

function ErrorState({
  error,
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-border bg-surface p-6 text-center"
    >

      <p className="text-sm text-danger">
        {error}
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded-xl bg-primary-soft px-4 py-2 text-sm font-semibold text-primary transition hover:opacity-80"
      >
        Try Again
      </button>

    </div>
  );
}

// ==========================================
// DATE RANGE FORMAT
// ==========================================

function formatRangeDate(value) {
  if (!value) return "";

  const date = String(value).slice(0, 10);

  return /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? date.split("-").reverse().join("/")
    : date;
}

// ==========================================
// MAIN ANALYTICS PAGE
// ==========================================

export default function Analytics() {
  const [period, setPeriod] = useState("6");

  const [activeTab, setActiveTab] =
    useState("overview");

  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [selectedStudent, setSelectedStudent] =
    useState(null);

  const [reloadKey, setReloadKey] =
    useState(0);

  const pageRef = useRef(null);

  // ==========================================
  // FETCH ANALYTICS
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const fetchAnalytics = async () => {
      try {

        setLoading(true);
        setError("");
        setData(null);

        const response = await getAnalytics(period);

        if (!cancelled) {
          setData(response);
        }

      } catch (error) {

        if (!cancelled) {
          setError(
            error.response?.data?.message ||
              "Unable to load analytics"
          );
        }

      } finally {

        if (!cancelled) {
          setLoading(false);
        }

      }
    };

    fetchAnalytics();

    return () => {
      cancelled = true;
    };

  }, [period, reloadKey]);

  // ==========================================
  // REFRESH ANALYTICS
  // ==========================================

  const handleRefresh = () => {
    setReloadKey((previous) => previous + 1);
  };

  // ==========================================
  // VIEW STUDENT ANALYTICS
  // ==========================================

  const handleViewStudent = (studentId) => {
    if (!studentId) return;

    setActiveTab("students");

    setSelectedStudent(studentId);

    pageRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleBack = () => {
    setSelectedStudent(null);

    setActiveTab("students");

    pageRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const overview = data?.overview || {};

  const dateRange = data?.dateRange;

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div
      ref={pageRef}
      className="w-full min-w-0 scroll-mt-20 space-y-4"
    >

      {/* Compact Page Header */}
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

        <div className="min-w-0">

          <h1 className="text-xl font-bold tracking-tight text-heading sm:text-2xl">
            Performance Analytics
          </h1>

          <p className="mt-1 text-xs text-muted sm:text-sm">
            Monitor student growth and debate performance.
          </p>

        </div>

        <div className="flex items-center gap-2">

          {/* Date Filter */}
          <select
            aria-label="Analytics period"
            value={period}
            onChange={(event) =>
              setPeriod(event.target.value)
            }
            className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-sm text-heading outline-none transition focus:border-primary sm:flex-none"
          >

            <option value="1">
              This Month
            </option>

            <option value="3">
              Last 3 Months
            </option>

            <option value="6">
              Last 6 Months
            </option>

            <option value="12">
              Last 12 Months
            </option>

            <option value="all">
              All Time
            </option>

          </select>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading && !selectedStudent}
            aria-label="Refresh analytics"
            title="Refresh analytics"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted transition hover:border-primary hover:text-primary disabled:opacity-50"
          >

            <RefreshCw
              size={18}
              className={
                loading && !selectedStudent
                  ? "animate-spin"
                  : ""
              }
            />

          </button>

        </div>

      </header>

      {/* Individual Student Analytics */}
      {selectedStudent ? (

        <StudentAnalytics
          key={`${selectedStudent}-${reloadKey}`}
          studentId={selectedStudent}
          period={period}
          onBack={handleBack}
        />

      ) : loading ? (

        <LoadingState />

      ) : error ? (

        <ErrorState
          error={error}
          onRetry={handleRefresh}
        />

      ) : data ? (

        <>

          {/* Selected Date Range */}
          {dateRange && (

            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">

              <CalendarDays size={14} />

              <span>

                {dateRange.startDate
                  ? formatRangeDate(dateRange.startDate)
                  : "All historical records"}

                {dateRange.endDate &&
                  ` — ${formatRangeDate(dateRange.endDate)}`}

              </span>

            </div>

          )}

          {/* Compact Statistics */}
          <OverviewStatistics
            overview={overview}
          />

          {/* Analytics Navigation */}
          <AnalyticsTabs
            activeTab={activeTab}
            onChange={setActiveTab}
          />

          {/* Overview Tab */}
          {activeTab === "overview" && (

            <OverviewTab data={data} />

          )}

          {/* Skills and Attendance Tab */}
          {activeTab === "skills" && (

            <SkillsTab data={data} />

          )}

          {/* Students Tab */}
          {activeTab === "students" && (

            <StudentsTab
              data={data}
              onViewStudent={handleViewStudent}
            />

          )}

          {/* Data Information */}
          <p className="py-1 text-center text-[11px] text-muted">
            Analytics based on saved attendance and evaluations of completed debates.
          </p>

        </>

      ) : (

        <ErrorState
          error="No analytics data available."
          onRetry={handleRefresh}
        />

      )}

    </div>
  );
}
