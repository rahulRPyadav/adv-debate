import { useEffect, useState } from "react";

import {
  CalendarDays,
  Search,
  Users,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  Inbox,
  RefreshCw,
} from "lucide-react";

import {
  getAttendanceHistory,
} from "../../services/attendanceService";

export default function AttendanceHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAttendanceHistory();

      setHistory(response.history || []);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to fetch attendance history"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const filteredHistory = history.filter((item) =>
    (item.debate?.topic || "")
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-5">

      {/* Search */}
      <div className="flex gap-3 rounded-2xl border border-border bg-white p-4">

        <div className="relative flex-1">

          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            type="search"
            aria-label="Search attendance history"
            placeholder="Search debate history..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-border py-3 pl-10 pr-4 text-sm outline-none focus:border-primary"
          />

        </div>

        <button
          onClick={fetchHistory}
          disabled={loading}
          aria-label="Refresh attendance history"
          className="rounded-xl border border-border p-3 text-muted hover:bg-background"
        >
          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />
        </button>

      </div>

      {loading ? (

        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-border bg-white">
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
            onClick={fetchHistory}
            className="mt-4 text-sm font-medium text-primary"
          >
            Try Again
          </button>

        </div>

      ) : filteredHistory.length === 0 ? (

        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-border bg-white p-6">

          <Inbox size={38} className="mb-4 text-muted" />

          <h3 className="font-semibold">
            No attendance records found
          </h3>

          <p className="mt-2 text-sm text-muted">
            Saved attendance records will appear here.
          </p>

        </div>

      ) : (

        filteredHistory.map((item) => (

          <article
            key={item._id}
            className="rounded-2xl border border-border bg-white p-5 shadow-sm"
          >

            {/* Debate Information */}
            <div className="flex items-start gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f8eee7] text-primary">
                <CalendarDays size={22} />
              </div>

              <div className="min-w-0 flex-1">

                <h3 className="break-words font-semibold">
                  {item.debate?.topic || "Unknown Debate"}
                </h3>

                <p className="mt-1 text-xs text-muted">
                  {item.debate?.date
                    ? new Date(
                        `${item.debate.date}T00:00:00`
                      ).toLocaleDateString("en-IN")
                    : "Date unavailable"}
                </p>

                <p className="mt-1 text-xs capitalize text-muted">
                  {item.debate?.status}
                </p>

              </div>

              <span className="rounded-lg bg-green-50 px-3 py-2 text-sm font-semibold text-success">
                {item.stats?.percentage ?? "—"}%
              </span>

            </div>

            {/* Statistics */}
            <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl bg-background p-4">

              <div>
                <p className="text-xs text-muted">
                  Participants
                </p>

                <p className="mt-1 text-xl font-bold">
                  {item.stats?.total || 0}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">
                  Present
                </p>

                <p className="mt-1 text-xl font-bold text-success">
                  {item.stats?.present || 0}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">
                  Absent
                </p>

                <p className="mt-1 text-xl font-bold text-danger">
                  {item.stats?.absent || 0}
                </p>
              </div>

            </div>

            {/* Attendance Details */}
            <button
              type="button"
              aria-expanded={expanded === item._id}
              onClick={() =>
                setExpanded(
                  expanded === item._id
                    ? null
                    : item._id
                )
              }
              className="mt-4 flex w-full items-center justify-between text-sm font-medium text-primary"
            >
              <span className="flex items-center gap-2">
                <Users size={17} />
                View Student Attendance
              </span>

              {expanded === item._id ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </button>

            {expanded === item._id && (

              <div className="mt-4 space-y-3 border-t border-border pt-4">

                {item.records.map((record, index) => (

                  <div
                    key={record.student?._id || index}
                    className="flex items-center justify-between gap-3 rounded-xl bg-background p-3"
                  >

                    <div>
                      <p className="text-sm font-medium">
                        {record.student?.name ||
                          "Unknown Student"}
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        Team {record.team}
                      </p>
                    </div>

                    <span
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                        record.status === "present"
                          ? "bg-green-50 text-success"
                          : "bg-red-50 text-danger"
                      }`}
                    >
                      {record.status}
                    </span>

                  </div>

                ))}

                <p className="pt-2 text-xs text-muted">
                  Marked by:{" "}
                  {item.markedBy?.name || "Administrator"}
                  {" · "}
                  {new Date(item.markedAt)
                    .toLocaleString("en-IN")}
                </p>

              </div>

            )}

          </article>

        ))

      )}

    </div>
  );
}