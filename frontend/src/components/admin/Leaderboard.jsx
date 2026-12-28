import { useEffect, useState } from "react";

import {
  Trophy,
  Users,
  Star,
  Search,
  RefreshCw,
  LoaderCircle,
  Inbox,
} from "lucide-react";

import StatCard from "./StatCard";

import {
  getLeaderboard,
} from "../../services/resultService";

export default function Leaderboard() {
  const [students, setStudents] = useState([]);
  const [totalDebates, setTotalDebates] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getLeaderboard();

      setStudents(response.leaderboard || []);

      setTotalDebates(
        response.totalPublishedDebates || 0
      );

    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to load leaderboard"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const filteredStudents = students.filter(
    (student) => {
      const query = search.trim().toLowerCase();

      return (
        student.name.toLowerCase().includes(query) ||
        student.studentId.toLowerCase().includes(query)
      );
    }
  );

  // Include all students sharing the top three ranks
  const podiumStudents = students.filter(
    (student) => student.rank <= 3
  );

  // Traditional podium order for three distinct ranks
  const podium =
    podiumStudents.length === 3 &&
    new Set(
      podiumStudents.map((student) => student.rank)
    ).size === 3
      ? [
          podiumStudents[1],
          podiumStudents[0],
          podiumStudents[2],
        ]
      : podiumStudents;

  const highestAverage =
    students[0]?.averageScore ?? "—";

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center rounded-2xl border border-border bg-white">

        <LoaderCircle
          size={32}
          className="animate-spin text-primary"
        />

      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-border bg-white p-8 text-center">

        <p className="text-sm text-danger">
          {error}
        </p>

        <button
          onClick={fetchLeaderboard}
          className="mt-4 text-sm font-semibold text-primary"
        >
          Try Again
        </button>

      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Statistics */}
      <section className="grid gap-3 sm:grid-cols-3">

        <StatCard
          title="Ranked Students"
          value={students.length}
          icon={Users}
          description="Overall leaderboard"
        />

        <StatCard
          title="Published Debates"
          value={totalDebates}
          icon={Trophy}
          description="Included in rankings"
        />

        <StatCard
          title="Highest Average"
          value={highestAverage}
          icon={Star}
          description="Out of 100"
        />

      </section>

      {/* Podium */}
      {podium.length > 0 && (

        <section className="rounded-2xl border border-border bg-white p-5 sm:p-8">

          <div className="text-center">

            <Trophy
              size={32}
              className="mx-auto text-primary"
            />

            <h2 className="mt-3 text-xl font-bold">
              Top Performers
            </h2>

            <p className="mt-2 text-sm text-muted">
              Celebrating outstanding debate performance
            </p>

          </div>

          <div className="mx-auto mt-8 flex max-w-3xl flex-wrap items-end justify-center gap-3 sm:gap-6">

            {podium.map((student) => (

              <div
                key={student.student}
                className="flex w-[29%] min-w-[95px] max-w-[180px] flex-col items-center text-center"
              >

                <span className="text-3xl">

                  {student.rank === 1
                    ? "🥇"
                    : student.rank === 2
                    ? "🥈"
                    : "🥉"}

                </span>

                <div
                  className={`mt-3 flex items-center justify-center rounded-full bg-[#f8eee7] font-bold text-primary ${
                    student.rank === 1
                      ? "h-20 w-20 text-3xl"
                      : "h-16 w-16 text-2xl"
                  }`}
                >

                  {student.name.charAt(0)}

                </div>

                <h3 className="mt-3 break-words text-sm font-semibold">
                  {student.name}
                </h3>

                <p className="mt-1 text-lg font-bold text-primary">
                  {student.averageScore}
                </p>

                <p className="mt-1 text-xs text-muted">
                  {student.totalDebates} debates
                </p>

                <div
                  className={`mt-4 flex w-full items-center justify-center rounded-t-xl text-3xl font-bold ${
                    student.rank === 1
                      ? "h-32 bg-primary text-white"
                      : student.rank === 2
                      ? "h-24 bg-[#e8d5c7] text-primary"
                      : "h-16 bg-[#f8eee7] text-primary"
                  }`}
                >

                  {student.rank}

                </div>

              </div>

            ))}

          </div>

        </section>

      )}

      {/* Search */}
      <section className="flex gap-3 rounded-2xl border border-border bg-white p-4">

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

        <button
          onClick={fetchLeaderboard}
          aria-label="Refresh leaderboard"
          className="rounded-xl border border-border p-3 text-muted hover:bg-background"
        >

          <RefreshCw size={18} />

        </button>

      </section>

      {/* Leaderboard Table */}
      <section className="overflow-hidden rounded-2xl border border-border bg-white">

        <div className="border-b border-border p-5">

          <h2 className="font-semibold">
            Overall Student Rankings
          </h2>

          <p className="mt-1 text-xs text-muted">
            Ranked by average published evaluation score
          </p>

        </div>

        {filteredStudents.length === 0 ? (

          <div className="flex min-h-64 flex-col items-center justify-center p-6 text-center">

            <Inbox
              size={38}
              className="mb-3 text-muted"
            />

            <h3 className="font-semibold">
              No Students Found
            </h3>

            <p className="mt-2 text-sm text-muted">

              {search
                ? "Try a different search."
                : "Publish debate results to generate rankings."}

            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full min-w-[1050px] text-left text-sm">

              <thead className="bg-background text-xs text-muted">

                <tr>
                  <th className="p-4">Rank</th>
                  <th className="p-4">Student</th>
                  <th className="p-4">Debates</th>
                  <th className="p-4">Wins</th>
                  <th className="p-4">Losses</th>
                  <th className="p-4">Draws</th>
                  <th className="p-4">Win Rate</th>
                  <th className="p-4">Best Speaker</th>
                  <th className="p-4">Highest</th>
                  <th className="p-4">Average</th>
                </tr>

              </thead>

              <tbody>

                {filteredStudents.map((student) => (

                  <tr
                    key={student.student}
                    className="border-b border-border last:border-0 hover:bg-background"
                  >

                    <td className="p-4 font-bold text-primary">
                      #{student.rank}
                    </td>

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

                        </div>

                      </div>

                    </td>

                    <td className="p-4">
                      {student.totalDebates}
                    </td>

                    <td className="p-4 font-medium text-success">
                      {student.wins}
                    </td>

                    <td className="p-4 font-medium text-danger">
                      {student.losses}
                    </td>

                    <td className="p-4">
                      {student.draws}
                    </td>

                    <td className="p-4">
                      {student.winRate}%
                    </td>

                    <td className="p-4">

                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#f8eee7] px-2 py-1 text-primary">

                        <Star size={14} />

                        {student.bestSpeakerAwards}

                      </span>

                    </td>

                    <td className="p-4">
                      {student.highestScore}
                    </td>

                    <td className="p-4 font-bold text-primary">
                      {student.averageScore}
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

    </div>
  );
}