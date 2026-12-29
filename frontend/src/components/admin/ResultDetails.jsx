import {
  Trophy,
  Award,
  Users,
  UserCheck,
  UserX,
  Medal,
  CircleCheck,
} from "lucide-react";

import StatCard from "./StatCard";
import SharedStudentAvatar from "../common/SharedStudentAvatar";

import {
  calculateGrade,
  formatDebateDate,
} from "../../utils/evaluationUtils";

const teamNames = {
  A: "Team A — For",
  B: "Team B — Against",
  draw: "Debate Draw",
};

export default function ResultDetails({
  result,
  published = false,
}) {
  if (!result) return null;

  const bestSpeakers = result.rankings.filter(
    (student) => student.rank === 1
  );

  const winningScore =
    result.winner === "A"
      ? result.teamA.averageScore
      : result.winner === "B"
      ? result.teamB.averageScore
      : result.teamA.averageScore;

  return (
    <div className="space-y-6">

      {/* Debate Information */}
      <section className="rounded-2xl border border-border bg-white p-5">

        <div className="flex flex-wrap items-start justify-between gap-3">

          <div>
            <h2 className="text-lg font-semibold">
              {result.topic}
            </h2>

            <p className="mt-2 text-sm text-muted">
              {formatDebateDate(result.debateDate)}
            </p>
          </div>

          <span
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              published
                ? "bg-green-50 text-success"
                : "bg-orange-50 text-orange-700"
            }`}
          >
            {published ? "Published" : "Result Preview"}
          </span>

        </div>

      </section>

      {/* Attendance Summary */}
      <section className="grid gap-3 sm:grid-cols-3">

        <StatCard
          title="Total Participants"
          value={result.totalParticipants}
          icon={Users}
          description="Registered participants"
        />

        <StatCard
          title="Present Students"
          value={result.totalPresent}
          icon={UserCheck}
          description="Evaluated students"
        />

        <StatCard
          title="Absent Students"
          value={result.totalAbsent}
          icon={UserX}
          description="Excluded from scoring"
        />

      </section>

      {/* Winning Team */}
      <section className="rounded-2xl border border-border bg-white p-8 text-center shadow-sm">

        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#f8eee7] text-primary">

          <Trophy size={46} strokeWidth={1.6} />

        </div>

        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-muted">

          {result.winner === "draw"
            ? "Final Result"
            : "Winning Team"}

        </p>

        <h2 className="mt-3 text-2xl font-bold text-primary sm:text-3xl">
          {teamNames[result.winner]}
        </h2>

        <p className="mt-3 text-3xl font-bold">
          {winningScore}

          <span className="text-base text-muted">
            /100
          </span>
        </p>

        <p className="mt-2 text-sm text-muted">

          {result.winner === "draw"
            ? "Both teams achieved equal average scores"
            : "Average team performance score"}

        </p>

      </section>

      {/* Team Comparison */}
      <section className="grid gap-4 sm:grid-cols-2">

        {[
          {
            id: "A",
            name: "Team A — For",
            data: result.teamA,
          },
          {
            id: "B",
            name: "Team B — Against",
            data: result.teamB,
          },
        ].map((team) => (

          <article
            key={team.id}
            className="rounded-2xl border border-border bg-white p-5"
          >

            <div className="flex items-center justify-between gap-2">

              <h3 className="font-semibold">
                {team.name}
              </h3>

              {result.winner === team.id && (
                <span className="rounded-lg bg-green-50 px-2 py-1 text-xs font-semibold text-success">
                  Winner
                </span>
              )}

            </div>

            <p className="mt-5 text-3xl font-bold text-primary">
              {team.data.averageScore}
            </p>

            <p className="mt-1 text-xs text-muted">
              Average Score /100
            </p>

            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-background">

              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width: `${team.data.averageScore}%`,
                }}
              />

            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4">

              <div>
                <p className="text-xs text-muted">
                  Present Students
                </p>

                <p className="mt-1 font-semibold">
                  {team.data.totalStudents}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">
                  Total Score
                </p>

                <p className="mt-1 font-semibold">
                  {team.data.totalScore}
                </p>
              </div>

            </div>

          </article>

        ))}

      </section>

      {/* Best Speakers */}
      <section className="rounded-2xl border border-border bg-white p-5">

        <div className="mb-5 flex items-center gap-2">

          <Award
            size={23}
            className="text-primary"
          />

          <h2 className="font-semibold">

            {bestSpeakers.length > 1
              ? "Best Speakers"
              : "Best Speaker"}

          </h2>

        </div>

        <div className="grid gap-3 lg:grid-cols-2">

          {bestSpeakers.map((student) => (

            <div
              key={student.student}
              className="flex items-center gap-4 rounded-xl bg-[#f8eee7] p-4"
            >

              <SharedStudentAvatar
                studentId={
                  student.student?._id || student.student
                }
                name={student.name}
                className="h-14 w-14 text-xl"
              />

              <div className="min-w-0 flex-1">

                <h3 className="font-semibold">
                  {student.name}
                </h3>

                <p className="mt-1 text-xs text-muted">
                  {student.studentId}
                </p>

                <p className="mt-1 text-xs text-muted">
                  Team {student.team} · Grade {student.grade}
                </p>

              </div>

              <div className="text-right">

                <p className="text-2xl font-bold text-primary">
                  {student.totalScore}
                </p>

                <p className="text-xs text-muted">
                  /100
                </p>

              </div>

            </div>

          ))}

        </div>

      </section>

      {/* Individual Rankings */}
      <section className="overflow-hidden rounded-2xl border border-border bg-white">

        <div className="flex items-center gap-2 border-b border-border p-5">

          <Medal
            size={22}
            className="text-primary"
          />

          <h2 className="font-semibold">
            Individual Rankings
          </h2>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[650px] text-left text-sm">

            <thead className="bg-background text-xs text-muted">

              <tr>
                <th className="p-4">Rank</th>
                <th className="p-4">Student</th>
                <th className="p-4">Team</th>
                <th className="p-4">Score</th>
                <th className="p-4">Grade</th>
              </tr>

            </thead>

            <tbody>

              {result.rankings.map((student) => (

                <tr
                  key={student.student}
                  className="border-b border-border last:border-0 hover:bg-background"
                >

                  <td className="p-4 font-bold text-primary">

                    {student.rank === 1
                      ? "🥇"
                      : student.rank === 2
                      ? "🥈"
                      : student.rank === 3
                      ? "🥉"
                      : `#${student.rank}`}

                  </td>

                  <td className="p-4">

                    <div className="flex items-center gap-3">

                      <SharedStudentAvatar
                        studentId={
                          student.student?._id || student.student
                        }
                        name={student.name}
                        className="h-10 w-10"
                      />

                      <div>

                        <p className="font-semibold">
                          {student.name}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          {student.studentId}
                        </p>

                      </div>

                    </div>

                  </td>

                  <td className="p-4">
                    Team {student.team}
                  </td>

                  <td className="p-4 font-semibold text-primary">
                    {student.totalScore}/100
                  </td>

                  <td className="p-4">

                    <span
                      className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                        calculateGrade(student.totalScore).color
                      }`}
                    >
                      {student.grade}
                    </span>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </section>

      {/* Publication Information */}
      {published && result.publishedAt && (

        <section className="flex items-start gap-3 rounded-xl border border-green-100 bg-green-50 p-4">

          <CircleCheck
            size={21}
            className="shrink-0 text-success"
          />

          <div>

            <p className="text-sm font-semibold text-success">
              Result Published
            </p>

            <p className="mt-1 text-xs text-green-700">

              {new Date(
                result.publishedAt
              ).toLocaleString("en-IN")}

            </p>

            {result.publishedBy?.name && (

              <p className="mt-1 text-xs text-green-700">
                Published by {result.publishedBy.name}
              </p>

            )}

          </div>

        </section>

      )}

    </div>
  );
}