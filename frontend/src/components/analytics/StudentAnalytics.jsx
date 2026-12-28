import { useEffect, useState } from "react";

import {
  ArrowLeft,
  Star,
  Trophy,
  UserCheck,
  TrendingUp,
  MessagesSquare,
  LoaderCircle,
  Inbox,
} from "lucide-react";

import StatCard from "../admin/StatCard";

import {
  PerformanceTrend,
  SkillAnalysis,
  AttendanceChart,
  DebateScoreTrend,
} from "./AnalyticsCharts";

import {
  ImprovementValue,
} from "./StudentPerformance";

import {
  getStudentAnalytics,
} from "../../services/analyticsService";

export default function StudentAnalytics({
  studentId,
  period,
  onBack,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");
        setData(null);

        const response = await getStudentAnalytics(
          studentId,
          period
        );

        if (!cancelled) {
          setData(response);
        }

      } catch (error) {
        if (!cancelled) {
          setError(
            error.response?.data?.message ||
              "Unable to load student analytics"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };

  }, [studentId, period, reloadKey]);

  return (
    <div className="space-y-6">

      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm font-medium text-primary"
      >

        <ArrowLeft size={18} />

        Back to Overall Analytics

      </button>

      {loading ? (

        <div className="flex min-h-72 items-center justify-center rounded-2xl border border-border bg-white">

          <LoaderCircle
            size={32}
            className="animate-spin text-primary"
          />

        </div>

      ) : error ? (

        <div className="rounded-2xl border border-border bg-white p-8 text-center">

          <p className="text-sm text-danger">
            {error}
          </p>

          <button
            onClick={() =>
              setReloadKey((prev) => prev + 1)
            }
            className="mt-3 text-sm font-medium text-primary"
          >
            Try Again
          </button>

        </div>

      ) : data && (

        <>

          {/* Student Profile */}
          <section className="rounded-2xl border border-border bg-white p-6">

            <div className="flex flex-wrap items-center gap-5">

              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#f8eee7] text-3xl font-bold text-primary">
                {data.student.name.charAt(0)}
              </div>

              <div className="min-w-0 flex-1">

                <h2 className="text-2xl font-bold">
                  {data.student.name}
                </h2>

                <p className="mt-1 text-sm text-muted">
                  {data.student.studentId}
                </p>

                <p className="mt-1 break-all text-sm text-muted">
                  {data.student.email}
                </p>

                <span
                  className={`mt-3 inline-block rounded-lg px-3 py-1 text-xs font-medium ${
                    data.student.isActive
                      ? "bg-green-50 text-success"
                      : "bg-red-50 text-danger"
                  }`}
                >

                  {data.student.isActive
                    ? "Active Student"
                    : "Inactive Student"}

                </span>

              </div>

            </div>

          </section>

          {/* Student Statistics */}
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

            <StatCard
              title="Average Score"
              value={data.overview.averageScore ?? "—"}
              icon={Star}
              description="Average out of 100"
            />

            <StatCard
              title="Highest Score"
              value={data.overview.highestScore ?? "—"}
              icon={Trophy}
              description="Best evaluation score"
            />

            <StatCard
              title="Attendance"
              value={
                data.overview.attendance.attendanceRate == null
                  ? "—"
                  : `${data.overview.attendance.attendanceRate}%`
              }
              icon={UserCheck}
              description="Marked attendance records"
            />

            <StatCard
              title="Evaluated Debates"
              value={data.overview.evaluatedDebates}
              icon={MessagesSquare}
              description={`Assigned: ${data.overview.assignedDebates}`}
            />

          </section>

          {/* Improvement Summary */}
          <section className="rounded-2xl border border-border bg-white p-5">

            <div className="flex items-center gap-2">

              <TrendingUp
                size={22}
                className="text-primary"
              />

              <h2 className="font-semibold">
                Improvement Summary
              </h2>

            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">

              <div className="rounded-xl bg-background p-4">

                <p className="text-xs text-muted">
                  First Evaluation
                </p>

                <p className="mt-2 text-2xl font-bold">
                  {data.overview.firstScore ?? "—"}
                </p>

              </div>

              <div className="rounded-xl bg-background p-4">

                <p className="text-xs text-muted">
                  Latest Evaluation
                </p>

                <p className="mt-2 text-2xl font-bold">
                  {data.overview.latestScore ?? "—"}
                </p>

              </div>

              <div className="rounded-xl bg-background p-4">

                <p className="text-xs text-muted">
                  Score Improvement
                </p>

                <div className="mt-2 text-2xl font-bold">

                  <ImprovementValue
                    value={data.overview.improvement}
                  />

                </div>

              </div>

            </div>

            {data.overview.improvement == null && (

              <p className="mt-3 text-xs text-muted">
                At least two evaluations are required to calculate improvement.
              </p>

            )}

          </section>

          <DebateScoreTrend
            data={data.performanceHistory}
          />

          <PerformanceTrend
            data={data.monthlyTrend}
          />

          <div className="grid items-start gap-5 xl:grid-cols-2">

            <SkillAnalysis
              data={data.skillAnalysis}
            />

            <AttendanceChart
              data={data.overview.attendance}
            />

          </div>

          {/* Evaluation History */}
          <section className="space-y-4">

            <h2 className="text-lg font-semibold">
              Evaluation History
            </h2>

            {data.performanceHistory.length === 0 ? (

              <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-border bg-white">

                <Inbox
                  size={35}
                  className="text-muted"
                />

                <p className="mt-3 text-sm text-muted">
                  No evaluation history available.
                </p>

              </div>

            ) : (

              [...data.performanceHistory]
                .reverse()
                .map((item) => (

                  <article
                    key={item.debateId}
                    className="rounded-2xl border border-border bg-white p-5"
                  >

                    <div className="flex items-start justify-between gap-4">

                      <div className="min-w-0">

                        <h3 className="font-semibold">
                          {item.topic}
                        </h3>

                        <p className="mt-2 text-xs text-muted">

                          {item.date
                            .split("-")
                            .reverse()
                            .join("/")}

                          {" · "}Team {item.team}

                        </p>

                      </div>

                      <div className="shrink-0 text-right">

                        <p className="text-2xl font-bold text-primary">
                          {item.totalScore}
                        </p>

                        <p className="text-xs text-muted">
                          Grade {item.grade}
                        </p>

                      </div>

                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">

                      {data.skillAnalysis.map((skill) => (

                        <div
                          key={skill.key}
                          className="rounded-xl bg-background p-3"
                        >

                          <p className="text-xs text-muted">
                            {skill.name}
                          </p>

                          <p className="mt-2 font-semibold">

                            {item.scores?.[skill.key] ?? "—"}

                            <span className="text-xs text-muted">
                              /20
                            </span>

                          </p>

                        </div>

                      ))}

                    </div>

                    <div className="mt-4 border-t border-border pt-4">

                      <p className="text-xs font-semibold text-muted">
                        EVALUATOR FEEDBACK
                      </p>

                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">

                        {item.feedback ||
                          "No feedback provided."}

                      </p>

                    </div>

                  </article>

                ))

            )}

          </section>

        </>

      )}

    </div>
  );
}