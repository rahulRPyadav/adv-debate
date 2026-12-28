import { useEffect, useState } from "react";

import {
  Users,
  Star,
  TrendingUp,
  TrendingDown,
  ClipboardCheck,
  LoaderCircle,
  Inbox,
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";

import StatCard from "./StatCard";

import {
  getStudents,
} from "../../services/studentService";

import {
  getStudentEvaluations,
} from "../../services/evaluationService";

import {
  evaluationCriteria,
  formatDebateDate,
  calculateGrade,
} from "../../utils/evaluationUtils";

export default function StudentPerformance() {
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [report, setReport] = useState(null);

  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);

  const [error, setError] = useState("");
  const [reportError, setReportError] = useState("");

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getStudents();

      setStudents(response.students || []);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to load students"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    let cancelled = false;

    setReport(null);
    setReportError("");

    if (!studentId) {
      setReportLoading(false);
      return;
    }

    const fetchReport = async () => {
      try {
        setReportLoading(true);

        const response = await getStudentEvaluations(
          studentId
        );

        if (!cancelled) {
          setReport(response);
        }
      } catch (error) {
        if (!cancelled) {
          setReportError(
            error.response?.data?.message ||
              "Unable to load student performance"
          );
        }
      } finally {
        if (!cancelled) {
          setReportLoading(false);
        }
      }
    };

    fetchReport();

    return () => {
      cancelled = true;
    };
  }, [studentId]);

  const evaluations = report?.evaluations || [];

  const chronologicalEvaluations = [
    ...evaluations,
  ].sort((a, b) => {
    const first = `${a.debate?.date || ""}T${a.debate?.time || "00:00"}`;

    const second = `${b.debate?.date || ""}T${b.debate?.time || "00:00"}`;

    return first.localeCompare(second);
  });

  const chartData = chronologicalEvaluations.map(
    (item, index) => ({
      name: `D${index + 1}`,
      topic: item.debate?.topic,
      date: formatDebateDate(item.debate?.date),
      score: item.totalScore,
    })
  );

  const radarLabels = [
    "Communication",
    "Confidence",
    "Knowledge",
    "Reasoning",
    "Rebuttal",
  ];

  const radarData = evaluationCriteria.map(
    (item, index) => ({
      skill: radarLabels[index],
      score:
        report?.stats?.averageScores?.[item.key] || 0,
    })
  );

  const improvement =
    chartData.length >= 2
      ? chartData[chartData.length - 1].score -
        chartData[0].score
      : null;

  return (
    <div className="space-y-6">

      {/* Student Selection */}
      <section className="rounded-2xl border border-border bg-white p-5">

        <label
          htmlFor="performance-student"
          className="mb-3 block text-sm font-semibold"
        >
          Select Student
        </label>

        {loading ? (

          <LoaderCircle
            size={24}
            className="animate-spin text-primary"
          />

        ) : error ? (

          <div>

            <p className="text-sm text-danger">
              {error}
            </p>

            <button
              onClick={fetchStudents}
              className="mt-3 text-sm text-primary"
            >
              Try Again
            </button>

          </div>

        ) : (

          <select
            id="performance-student"
            value={studentId}
            onChange={(event) =>
              setStudentId(event.target.value)
            }
            className="w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:border-primary"
          >

            <option value="">
              Choose a student
            </option>

            {students.map((student) => (

              <option
                key={student._id}
                value={student._id}
              >
                {student.name} — {student.studentId}
                {!student.isActive && " (Inactive)"}
              </option>

            ))}

          </select>

        )}

      </section>

      {reportLoading && (

        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-border bg-white">

          <LoaderCircle
            size={32}
            className="animate-spin text-primary"
          />

        </div>

      )}

      {reportError && (

        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-danger">
          {reportError}
        </div>

      )}

      {!studentId && !loading && (

        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-border bg-white p-6 text-center">

          <Users
            size={38}
            className="mb-4 text-muted"
          />

          <h3 className="font-semibold">
            Select a Student
          </h3>

          <p className="mt-2 text-sm text-muted">
            View individual performance and progress.
          </p>

        </div>

      )}

      {report && !reportLoading && (

        <>

          {/* Performance Statistics */}
          <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">

            <StatCard
              title="Evaluated Debates"
              value={report.stats.totalEvaluations}
              icon={ClipboardCheck}
              description="Total evaluations"
            />

            <StatCard
              title="Average Score"
              value={report.stats.averageScore ?? "—"}
              icon={Star}
              description="Out of 100"
            />

            <StatCard
              title="Highest Score"
              value={report.stats.highestScore ?? "—"}
              icon={TrendingUp}
              description="Best performance"
            />

            <StatCard
              title="Lowest Score"
              value={report.stats.lowestScore ?? "—"}
              icon={TrendingDown}
              description="Lowest performance"
            />

          </section>

          {evaluations.length === 0 ? (

            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-border bg-white p-6 text-center">

              <Inbox
                size={36}
                className="mb-3 text-muted"
              />

              <h3 className="font-semibold">
                No Performance Records
              </h3>

              <p className="mt-2 text-sm text-muted">
                Evaluate this student to generate reports.
              </p>

            </div>

          ) : (

            <>

              {/* Charts */}
              <section className="grid gap-5 xl:grid-cols-2">

                {/* Performance Trend */}
                <div className="min-w-0 rounded-2xl border border-border bg-white p-5">

                  <div className="flex flex-wrap items-start justify-between gap-3">

                    <div>

                      <h2 className="font-semibold">
                        Performance Trend
                      </h2>

                      <p className="mt-1 text-xs text-muted">
                        Debate-wise score progression
                      </p>

                    </div>

                    {improvement !== null && (

                      <span
                        className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                          improvement >= 0
                            ? "bg-green-50 text-success"
                            : "bg-red-50 text-danger"
                        }`}
                      >
                        {improvement > 0 ? "+" : ""}
                        {improvement} points
                      </span>

                    )}

                  </div>

                  <div className="mt-6 h-72">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <LineChart data={chartData}>

                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#e7e5e4"
                        />

                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11 }}
                        />

                        <YAxis
                          domain={[0, 100]}
                          tick={{ fontSize: 11 }}
                        />

                        <Tooltip
                          labelFormatter={(label, payload) =>
                            payload?.[0]?.payload?.topic ||
                            label
                          }
                        />

                        <Line
                          type="monotone"
                          dataKey="score"
                          name="Score"
                          stroke="#c27043"
                          strokeWidth={3}
                          dot={{ r: 4 }}
                          activeDot={{ r: 6 }}
                        />

                      </LineChart>

                    </ResponsiveContainer>

                  </div>

                  <p className="mt-2 text-xs text-muted">
                    Change from first to latest evaluated debate.
                  </p>

                </div>

                {/* Skill Radar Chart */}
                <div className="min-w-0 rounded-2xl border border-border bg-white p-5">

                  <h2 className="font-semibold">
                    Skill Assessment
                  </h2>

                  <p className="mt-1 text-xs text-muted">
                    Average score across five parameters
                  </p>

                  <div className="mt-5 h-72">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <RadarChart
                        data={radarData}
                        outerRadius="65%"
                      >

                        <PolarGrid stroke="#e7e5e4" />

                        <PolarAngleAxis
                          dataKey="skill"
                          tick={{ fontSize: 10 }}
                        />

                        <PolarRadiusAxis
                          domain={[0, 20]}
                          tick={{ fontSize: 10 }}
                        />

                        <Radar
                          name="Average Score"
                          dataKey="score"
                          stroke="#c27043"
                          fill="#c27043"
                          fillOpacity={0.2}
                          strokeWidth={2}
                        />

                        <Tooltip />

                      </RadarChart>

                    </ResponsiveContainer>

                  </div>

                </div>

              </section>

              {/* Skill-wise Scores */}
              <section className="rounded-2xl border border-border bg-white p-5">

                <h2 className="mb-6 font-semibold">
                  Skill-wise Performance
                </h2>

                <div className="space-y-5">

                  {evaluationCriteria.map((item) => {

                    const score =
                      report.stats.averageScores?.[item.key] || 0;

                    return (

                      <div key={item.key}>

                        <div className="flex justify-between text-sm">

                          <span>{item.label}</span>

                          <span className="font-semibold">
                            {score}/20
                          </span>

                        </div>

                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-background">

                          <div
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: `${score * 5}%`,
                            }}
                          />

                        </div>

                      </div>

                    );
                  })}

                </div>

              </section>

              {/* Evaluation History */}
              <section className="overflow-hidden rounded-2xl border border-border bg-white">

                <div className="border-b border-border p-5">

                  <h2 className="font-semibold">
                    Evaluation History
                  </h2>

                </div>

                <div className="overflow-x-auto">

                  <table className="w-full min-w-[650px] text-left text-sm">

                    <thead className="bg-background text-xs text-muted">

                      <tr>
                        <th className="p-4">Debate Topic</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Score</th>
                        <th className="p-4">Grade</th>
                        <th className="p-4">Performance</th>
                      </tr>

                    </thead>

                    <tbody>

                      {evaluations.map((item) => (

                        <tr
                          key={item._id}
                          className="border-b border-border last:border-0"
                        >

                          <td className="p-4 font-medium">
                            {item.debate?.topic}
                          </td>

                          <td className="p-4 text-muted">
                            {formatDebateDate(item.debate?.date)}
                          </td>

                          <td className="p-4 font-semibold text-primary">
                            {item.totalScore}/100
                          </td>

                          <td className="p-4">

                            <span
                              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                                calculateGrade(item.totalScore).color
                              }`}
                            >
                              {item.grade}
                            </span>

                          </td>

                          <td className="p-4 text-muted">
                            {item.performance}
                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              </section>

            </>

          )}

        </>

      )}

    </div>
  );
}