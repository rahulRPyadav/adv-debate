import { useEffect, useState } from "react";

import {
  Users,
  UserCheck,
  UserX,
  LoaderCircle,
  CalendarDays,
  Inbox,
} from "lucide-react";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts";

import StatCard from "./StatCard";

import {
  getStudents,
} from "../../services/studentService";

import {
  getStudentAttendance,
} from "../../services/attendanceService";

export default function StudentAttendanceReport() {
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [report, setReport] = useState(null);

  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);

  const [error, setError] = useState("");
  const [reportError, setReportError] = useState("");

  // Fetch students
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

  // Fetch selected student report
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

        const response = await getStudentAttendance(
          studentId
        );

        if (!cancelled) {
          setReport(response);
        }
      } catch (error) {
        if (!cancelled) {
          setReportError(
            error.response?.data?.message ||
              "Unable to load attendance report"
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

  const chartData = report
    ? report.stats.total > 0
      ? [
          {
            name: "Present",
            value: report.stats.present,
            color: "#16a34a",
          },
          {
            name: "Absent",
            value: report.stats.absent,
            color: "#dc2626",
          },
        ]
      : [
          {
            name: "No Records",
            value: 1,
            color: "#e7e5e4",
          },
        ]
    : [];

  return (
    <div className="space-y-6">

      {/* Student Selection */}
      <section className="rounded-2xl border border-border bg-white p-5">

        <label
          htmlFor="attendance-student"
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
            id="attendance-student"
            value={studentId}
            onChange={(e) =>
              setStudentId(e.target.value)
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

          <Users size={38} className="mb-4 text-muted" />

          <h3 className="font-semibold">
            Select a Student
          </h3>

          <p className="mt-2 text-sm text-muted">
            View individual attendance statistics and history.
          </p>

        </div>

      )}

      {report && !reportLoading && (

        <>

          {/* Statistics */}
          <section className="grid gap-4 sm:grid-cols-3">

            <StatCard
              title="Marked Debates"
              value={report.stats.total}
              icon={CalendarDays}
              description="Debates with attendance"
            />

            <StatCard
              title="Present"
              value={report.stats.present}
              icon={UserCheck}
              description="Attended debates"
            />

            <StatCard
              title="Absent"
              value={report.stats.absent}
              icon={UserX}
              description="Missed debates"
            />

          </section>

          {/* Attendance Chart */}
          <section className="rounded-2xl border border-border bg-white p-6">

            <h2 className="font-semibold">
              Attendance Overview
            </h2>

            <p className="mt-1 text-sm text-muted">
              {report.student.name}
            </p>

            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">

              <div className="relative h-52 w-52 shrink-0">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      innerRadius={72}
                      outerRadius={94}
                      startAngle={90}
                      endAngle={-270}
                      stroke="none"
                    >
                      {chartData.map((item) => (
                        <Cell
                          key={item.name}
                          fill={item.color}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                  <span className="text-3xl font-bold">
                    {report.stats.percentage === null
                      ? "—"
                      : `${report.stats.percentage}%`}
                  </span>

                  <span className="mt-1 text-xs text-muted">
                    Attendance
                  </span>

                </div>

              </div>

              <div className="w-full flex-1 space-y-4">

                <div className="flex items-center justify-between rounded-xl bg-background p-4">
                  <span className="text-sm text-muted">
                    Present Debates
                  </span>

                  <span className="font-bold text-success">
                    {report.stats.present}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-background p-4">
                  <span className="text-sm text-muted">
                    Absent Debates
                  </span>

                  <span className="font-bold text-danger">
                    {report.stats.absent}
                  </span>
                </div>

              </div>

            </div>

          </section>

          {/* Individual History */}
          <section className="overflow-hidden rounded-2xl border border-border bg-white">

            <div className="border-b border-border p-5">
              <h2 className="font-semibold">
                Attendance History
              </h2>
            </div>

            {report.history.length === 0 ? (

              <div className="flex min-h-48 flex-col items-center justify-center p-6 text-center">

                <Inbox size={32} className="mb-3 text-muted" />

                <p className="text-sm text-muted">
                  No attendance records available.
                </p>

              </div>

            ) : (

              <div className="overflow-x-auto">

                <table className="w-full min-w-[600px] text-left text-sm">

                  <thead className="bg-background text-xs text-muted">
                    <tr>
                      <th className="p-4">Debate Topic</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Team</th>
                      <th className="p-4">Attendance</th>
                    </tr>
                  </thead>

                  <tbody>

                    {report.history.map((item) => (

                      <tr
                        key={item.attendanceId}
                        className="border-b border-border last:border-0"
                      >

                        <td className="p-4 font-medium">
                          {item.debate?.topic}
                        </td>

                        <td className="p-4 text-muted">
                          {item.debate?.date
                            ? new Date(
                                `${item.debate.date}T00:00:00`
                              ).toLocaleDateString("en-IN")
                            : "—"}
                        </td>

                        <td className="p-4">
                          Team {item.team}
                        </td>

                        <td className="p-4">

                          <span
                            className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                              item.status === "present"
                                ? "bg-green-50 text-success"
                                : "bg-red-50 text-danger"
                            }`}
                          >
                            {item.status}
                          </span>

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

          </section>

        </>

      )}

    </div>
  );
}