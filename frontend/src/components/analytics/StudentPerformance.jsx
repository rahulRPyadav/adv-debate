import { useState } from "react";

import {
  Search,
  Eye,
  Inbox,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";

export function ImprovementValue({ value }) {
  if (value == null) {
    return <span className="text-muted">—</span>;
  }

  const Icon =
    value > 0
      ? TrendingUp
      : value < 0
      ? TrendingDown
      : Minus;

  return (
    <span
      className={`inline-flex items-center gap-1 font-medium ${
        value > 0
          ? "text-success"
          : value < 0
          ? "text-danger"
          : "text-muted"
      }`}
    >

      <Icon size={16} />

      {value > 0 ? "+" : ""}
      {value}

    </span>
  );
}

export default function StudentPerformance({
  students = [],
  onView,
}) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("averageScore");

  const getSortValue = (student) => {
    if (sortBy === "attendance") {
      return student.attendance?.attendanceRate;
    }

    return student[sortBy];
  };

  const filteredStudents = students
    .filter((student) => {
      const query = search.trim().toLowerCase();

      return (
        student.name.toLowerCase().includes(query) ||
        student.studentId.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      const valueA = getSortValue(a);
      const valueB = getSortValue(b);

      if (valueA == null && valueB == null) {
        return a.name.localeCompare(b.name);
      }

      if (valueA == null) return 1;
      if (valueB == null) return -1;

      return valueB - valueA;
    });

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-white">

      <div className="border-b border-border p-5">

        <h2 className="font-semibold">
          Student Performance
        </h2>

        <p className="mt-1 text-xs text-muted">
          Compare and analyse individual student growth
        </p>

      </div>

      {/* Search and Sorting */}
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row">

        <div className="relative flex-1">

          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search student..."
            className="w-full rounded-xl border border-border py-3 pl-10 pr-4 text-sm outline-none focus:border-primary"
          />

        </div>

        <select
          value={sortBy}
          onChange={(event) =>
            setSortBy(event.target.value)
          }
          className="rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none"
        >

          <option value="averageScore">
            Highest Average
          </option>

          <option value="improvement">
            Most Improved
          </option>

          <option value="attendance">
            Highest Attendance
          </option>

          <option value="evaluatedDebates">
            Most Evaluated Debates
          </option>

          <option value="highestScore">
            Highest Score
          </option>

        </select>

      </div>

      {filteredStudents.length === 0 ? (

        <div className="flex min-h-64 flex-col items-center justify-center p-6">

          <Inbox size={36} className="text-muted" />

          <p className="mt-3 font-semibold">
            No Students Found
          </p>

        </div>

      ) : (

        <div className="overflow-x-auto">

          <table className="w-full min-w-[950px] text-left text-sm">

            <thead className="bg-background text-xs text-muted">

              <tr>
                <th className="p-4">Student</th>
                <th className="p-4">Assigned</th>
                <th className="p-4">Evaluated</th>
                <th className="p-4">Average</th>
                <th className="p-4">Highest</th>
                <th className="p-4">Attendance</th>
                <th className="p-4">Improvement</th>
                <th className="p-4">Action</th>
              </tr>

            </thead>

            <tbody>

              {filteredStudents.map((student) => (

                <tr
                  key={student.student}
                  className="border-b border-border last:border-0 hover:bg-background"
                >

                  <td className="p-4">

                    <div className="flex items-center gap-3">

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f8eee7] font-bold text-primary">
                        {student.name.charAt(0)}
                      </div>

                      <div>

                        <p className="whitespace-nowrap font-semibold">
                          {student.name}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          {student.studentId}
                        </p>

                        {!student.isActive && (
                          <p className="mt-1 text-xs text-danger">
                            Inactive
                          </p>
                        )}

                      </div>

                    </div>

                  </td>

                  <td className="p-4">
                    {student.assignedDebates}
                  </td>

                  <td className="p-4">
                    {student.evaluatedDebates}
                  </td>

                  <td className="p-4 font-bold text-primary">
                    {student.averageScore ?? "—"}
                  </td>

                  <td className="p-4">
                    {student.highestScore ?? "—"}
                  </td>

                  <td className="p-4">

                    {student.attendance?.attendanceRate == null
                      ? "—"
                      : `${student.attendance.attendanceRate}%`}

                  </td>

                  <td className="p-4">

                    <ImprovementValue
                      value={student.improvement}
                    />

                  </td>

                  <td className="p-4">

                    <button
                      onClick={() =>
                        onView(student.student)
                      }
                      aria-label={`View analytics for ${student.name}`}
                      className="rounded-lg bg-[#f8eee7] p-2.5 text-primary transition hover:bg-[#efdfd3]"
                    >

                      <Eye size={18} />

                    </button>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

      <div className="border-t border-border p-4 text-xs text-muted">

        Showing {filteredStudents.length} of{" "}
        {students.length} students

      </div>

    </section>
  );
}