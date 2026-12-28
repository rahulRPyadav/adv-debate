import { useEffect, useState } from "react";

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
} from "lucide-react";

import StatCard from "../../components/admin/StatCard";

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

export default function Analytics() {
  const [period, setPeriod] = useState("6");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedStudent, setSelectedStudent] =
    useState(null);

  const [reloadKey, setReloadKey] = useState(0);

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

  const overview = data?.overview;

  const handleViewStudent = (studentId) => {
    setSelectedStudent(studentId);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <div className="space-y-7">

      {/* Page Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Performance Analytics
          </h1>

          <p className="mt-2 text-sm text-muted">
            Monitor student growth, attendance and debate performance.
          </p>

        </div>

        <div className="flex gap-2">

          <select
            value={period}
            onChange={(event) =>
              setPeriod(event.target.value)
            }
            className="flex-1 rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:border-primary"
          >

            <option value="1">This Month</option>
            <option value="3">Last 3 Months</option>
            <option value="6">Last 6 Months</option>
            <option value="12">Last 12 Months</option>
            <option value="all">All Time</option>

          </select>

          <button
            onClick={() =>
              setReloadKey((prev) => prev + 1)
            }
            disabled={loading && !selectedStudent}
            aria-label="Refresh analytics"
            className="rounded-xl border border-border bg-white p-3 text-primary hover:bg-background disabled:opacity-50"
          >

            <RefreshCw
              size={19}
              className={
                loading && !selectedStudent
                  ? "animate-spin"
                  : ""
              }
            />

          </button>

        </div>

      </section>

      {/* Individual Student Analytics */}
      {selectedStudent ? (

        <StudentAnalytics
          key={`${selectedStudent}-${reloadKey}`}
          studentId={selectedStudent}
          period={period}
          onBack={() => setSelectedStudent(null)}
        />

      ) : loading ? (

        <div className="flex min-h-96 flex-col items-center justify-center rounded-2xl border border-border bg-white">

          <LoaderCircle
            size={34}
            className="animate-spin text-primary"
          />

          <p className="mt-4 text-sm text-muted">
            Loading performance analytics...
          </p>

        </div>

      ) : error ? (

        <div className="rounded-2xl border border-border bg-white p-10 text-center">

          <p className="text-sm text-danger">
            {error}
          </p>

          <button
            onClick={() =>
              setReloadKey((prev) => prev + 1)
            }
            className="mt-4 text-sm font-semibold text-primary"
          >
            Try Again
          </button>

        </div>

      ) : data && (

        <>

          {/* Selected Date Range */}
          <p className="text-xs text-muted">

            {data.dateRange.startDate
              ? `Showing records from ${data.dateRange.startDate
                  .split("-")
                  .reverse()
                  .join("/")}`
              : "Showing all historical records"}

            {" to "}

            {data.dateRange.endDate
              .split("-")
              .reverse()
              .join("/")}

          </p>

          {/* Overview Statistics */}
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

            <StatCard
              title="Average Performance"
              value={overview.averageScore ?? "—"}
              icon={ChartNoAxesCombined}
              description="Average score out of 100"
            />

            <StatCard
              title="Attendance Rate"
              value={
                overview.attendanceRate == null
                  ? "—"
                  : `${overview.attendanceRate}%`
              }
              icon={UserCheck}
              description="Marked attendance records"
            />

            <StatCard
              title="Completed Debates"
              value={overview.completedDebates}
              icon={MessagesSquare}
              description="Selected period"
            />

            <StatCard
              title="Evaluated Students"
              value={overview.evaluatedStudents}
              icon={Users}
              description={`${overview.totalEvaluations} evaluations`}
            />

          </section>

          {/* Monthly Performance */}
          <PerformanceTrend
            data={data.monthlyTrend}
          />

          {/* Skill Insights */}
          <section className="grid gap-4 sm:grid-cols-2">

            <article className="rounded-2xl border border-border bg-white p-5">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-green-50 p-3 text-success">

                  <Award size={24} />

                </div>

                <div>

                  <p className="text-xs text-muted">
                    Strongest Skill
                  </p>

                  <h3 className="mt-1 font-semibold">
                    {data.strongestSkill?.name || "—"}
                  </h3>

                </div>

              </div>

              <p className="mt-4 text-3xl font-bold text-success">

                {data.strongestSkill
                  ? `${data.strongestSkill.percentage}%`
                  : "—"}

              </p>

            </article>

            <article className="rounded-2xl border border-border bg-white p-5">

              <div className="flex items-center gap-3">

                <div className="rounded-xl bg-[#f8eee7] p-3 text-primary">

                  <Target size={24} />

                </div>

                <div>

                  <p className="text-xs text-muted">
                    Skill Needing Improvement
                  </p>

                  <h3 className="mt-1 font-semibold">
                    {data.weakestSkill?.name || "—"}
                  </h3>

                </div>

              </div>

              <p className="mt-4 text-3xl font-bold text-primary">

                {data.weakestSkill
                  ? `${data.weakestSkill.percentage}%`
                  : "—"}

              </p>

            </article>

          </section>

          {/* Skill and Attendance Charts */}
          <section className="grid items-start gap-5 xl:grid-cols-2">

            <SkillAnalysis
              data={data.skillAnalysis}
            />

            <AttendanceChart
              data={data.attendance}
            />

          </section>

          {/* Top Performers and Improvement */}
          <section className="grid items-start gap-5 xl:grid-cols-2">

            <StudentComparison
              data={data.topPerformers}
            />

            <article className="rounded-2xl border border-border bg-white p-5">

              <div className="flex items-center gap-2">

                <TrendingUp
                  size={22}
                  className="text-success"
                />

                <h2 className="font-semibold">
                  Most Improved Students
                </h2>

              </div>

              <p className="mt-2 text-xs text-muted">
                Growth between first and latest evaluation
              </p>

              <div className="mt-5 space-y-3">

                {data.mostImproved.length === 0 ? (

                  <div className="flex min-h-48 flex-col items-center justify-center text-center">

                    <Inbox
                      size={32}
                      className="text-muted"
                    />

                    <p className="mt-3 text-sm text-muted">
                      No positive improvement recorded yet.
                    </p>

                  </div>

                ) : (

                  data.mostImproved.map((student) => (

                    <button
                      key={student.student}
                      onClick={() =>
                        handleViewStudent(student.student)
                      }
                      className="flex w-full items-center gap-3 rounded-xl bg-background p-3 text-left transition hover:bg-[#f8eee7]"
                    >

                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white font-bold text-primary">

                        {student.name.charAt(0)}

                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="text-sm font-semibold">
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

                    </button>

                  ))

                )}

              </div>

            </article>

          </section>

          {/* All Student Performance */}
          <StudentPerformance
            students={data.studentPerformance}
            onView={handleViewStudent}
          />

          <p className="text-center text-xs text-muted">
            Analytics based on saved attendance and evaluations of completed debates.
          </p>

        </>

      )}

    </div>
  );
}