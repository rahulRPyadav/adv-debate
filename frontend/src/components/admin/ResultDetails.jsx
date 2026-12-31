
import {
  Trophy,
  Award,
  Users,
  UserCheck,
  UserX,
  Medal,
  CircleCheck,
  CalendarDays,
} from "lucide-react";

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

// ==========================================
// COMPACT ATTENDANCE STAT
// ==========================================

function ResultStat({
  title,
  value,
  icon: Icon,
  color = "text-primary",
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-xl bg-background p-3 sm:flex-row sm:items-center sm:gap-3">

      <Icon
        size={20}
        className={`shrink-0 ${color}`}
      />

      <div className="min-w-0">

        <p className="text-[11px] text-muted sm:text-xs">
          {title}
        </p>

        <p className="text-xl font-bold text-heading">
          {value ?? "—"}
        </p>

      </div>

    </div>
  );
}

// ==========================================
// TEAM COMPARISON
// ==========================================

function TeamComparison({ result }) {
  const teams = [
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
  ];

  const winningScore =
    result.winner === "B"
      ? result.teamB?.averageScore
      : result.teamA?.averageScore;

  return (
    <section className="min-w-0 rounded-2xl border border-border bg-surface p-4">

      {/* Winning Team */}
      <div className="flex items-center gap-3 rounded-xl bg-primary-soft p-3.5">

        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface text-primary">

          <Trophy size={27} />

        </div>

        <div className="min-w-0 flex-1">

          <p className="text-xs text-muted">

            {result.winner === "draw"
              ? "Final Result"
              : "Winning Team"}

          </p>

          <h2 className="mt-1 text-base font-bold text-primary">

            {teamNames[result.winner] || "—"}

          </h2>

        </div>

        <div className="shrink-0 text-right">

          <p className="text-2xl font-bold text-heading">
            {winningScore ?? "—"}
          </p>

          <p className="text-xs text-muted">
            /100
          </p>

        </div>

      </div>

      {result.winner === "draw" && (

        <p className="mt-2 text-xs text-muted">
          Both teams achieved equal average scores.
        </p>

      )}

      {/* Team Comparison */}
      <div className="mt-4 space-y-4">

        {teams.map((team) => {
          const numericScore = Number(
            team.data?.averageScore
          );

          const percentage =
            Number.isFinite(numericScore)
              ? Math.min(
                  100,
                  Math.max(0, numericScore)
                )
              : 0;

          return (
            <div key={team.id}>

              <div className="flex items-center justify-between gap-2">

                <div className="flex flex-wrap items-center gap-2">

                  <h3 className="text-xs font-semibold text-heading sm:text-sm">
                    {team.name}
                  </h3>

                  {result.winner === team.id && (

                    <span className="rounded-md bg-success/10 px-2 py-1 text-[10px] font-semibold text-heading">
                      Winner
                    </span>

                  )}

                </div>

                <p className="shrink-0 text-sm font-bold text-primary">

                  {team.data?.averageScore ?? "—"}/100

                </p>

              </div>

              {/* Score Progress */}
              <div
                role="img"
                aria-label={`${team.name}: ${team.data?.averageScore ?? "unavailable"} out of 100`}
                className="mt-2 h-2 overflow-hidden rounded-full bg-border"
              >

                <div
                  className={`h-full rounded-full transition-all ${
                    result.winner === team.id
                      ? "bg-primary"
                      : "bg-primary/40"
                  }`}
                  style={{
                    width: `${percentage}%`,
                  }}
                />

              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">

                <span>

                  {team.data?.totalStudents ?? 0} present

                </span>

                <span>

                  Total score: {team.data?.totalScore ?? "—"}

                </span>

              </div>

            </div>
          );
        })}

      </div>

    </section>
  );
}

// ==========================================
// BEST SPEAKERS
// ==========================================

function BestSpeakers({ students }) {
  return (
    <section className="min-w-0 rounded-2xl border border-border bg-surface p-4">

      <div className="flex items-center gap-2">

        <Award
          size={21}
          className="text-primary"
        />

        <h2 className="text-sm font-semibold text-heading sm:text-base">

          {students.length > 1
            ? "Best Speakers"
            : "Best Speaker"}

        </h2>

      </div>

      {students.length === 0 ? (

        <p className="py-6 text-center text-xs text-muted">
          No best speaker available.
        </p>

      ) : (

        <div className="mt-3 space-y-2 xl:max-h-64 xl:overflow-y-auto">

          {students.map((student) => (

            <div
              key={
                student.student?._id ||
                student.student
              }
              className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-background p-3"
            >

              <SharedStudentAvatar
                studentId={
                  student.student?._id ||
                  student.student
                }
                name={student.name}
                className="h-11 w-11 shrink-0 text-base"
              />

              <div className="min-w-0 flex-1">

                <h3 className="break-words text-sm font-semibold text-heading">

                  {student.name}

                </h3>

                <p className="mt-1 text-xs text-muted">
                  {student.studentId}
                </p>

                <p className="mt-1 text-xs text-muted">

                  Team {student.team} · Grade {student.grade}

                </p>

              </div>

              <div className="shrink-0 text-right">

                <p className="text-xl font-bold text-primary">

                  {student.totalScore}

                </p>

                <p className="text-xs text-muted">
                  /100
                </p>

              </div>

            </div>

          ))}

        </div>

      )}

    </section>
  );
}

// ==========================================
// INDIVIDUAL RANKINGS
// ==========================================

function IndividualRankings({ rankings }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface">

      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">

        <div className="flex items-center gap-2">

          <Medal
            size={20}
            className="text-primary"
          />

          <h2 className="text-sm font-semibold text-heading sm:text-base">
            Individual Rankings
          </h2>

        </div>

        <p className="shrink-0 text-xs text-muted">

          {rankings.length} students

        </p>

      </div>

      {rankings.length === 0 ? (

        <p className="p-6 text-center text-sm text-muted">
          No rankings available.
        </p>

      ) : (

        <div className="overflow-x-auto">

          <table className="w-full min-w-[440px] text-left text-xs sm:text-sm">

            <thead className="bg-background text-xs text-muted">

              <tr>

                <th scope="col" className="px-3 py-2.5">
                  Rank
                </th>

                <th scope="col" className="px-3 py-2.5">
                  Student
                </th>

                <th scope="col" className="px-3 py-2.5">
                  Team
                </th>

                <th scope="col" className="px-3 py-2.5">
                  Score
                </th>

                <th scope="col" className="px-3 py-2.5">
                  Grade
                </th>

              </tr>

            </thead>

            <tbody>

              {rankings.map((student) => (

                <tr
                  key={
                    student.student?._id ||
                    student.student
                  }
                  className="border-b border-border transition last:border-0 hover:bg-background"
                >

                  {/* Rank */}
                  <td className="px-3 py-2.5 font-semibold text-primary">

                    <span title={`Rank ${student.rank}`}>

                      {student.rank === 1
                        ? "🥇"
                        : student.rank === 2
                          ? "🥈"
                          : student.rank === 3
                            ? "🥉"
                            : `#${student.rank}`}

                    </span>

                  </td>

                  {/* Student */}
                  <td className="px-3 py-2.5">

                    <div className="flex items-center gap-2.5">

                      <SharedStudentAvatar
                        studentId={
                          student.student?._id ||
                          student.student
                        }
                        name={student.name}
                        className="h-8 w-8 shrink-0"
                      />

                      <div className="min-w-0">

                        <p className="font-semibold text-heading">

                          {student.name}

                        </p>

                        <p className="mt-0.5 text-[11px] text-muted">

                          {student.studentId}

                        </p>

                      </div>

                    </div>

                  </td>

                  {/* Team */}
                  <td className="whitespace-nowrap px-3 py-2.5 text-muted">

                    Team {student.team}

                  </td>

                  {/* Score */}
                  <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-primary">

                    {student.totalScore}/100

                  </td>

                  {/* Grade */}
                  <td className="px-3 py-2.5">

                    <span
                      className={`rounded-md px-2 py-1 text-xs font-semibold ${
                        calculateGrade(
                          student.totalScore
                        ).color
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

      )}

    </section>
  );
}

// ==========================================
// MAIN RESULT DETAILS
// ==========================================

export default function ResultDetails({
  result,
  published = false,
}) {
  if (!result) return null;

  const rankings = result.rankings || [];

  const bestSpeakers = rankings.filter(
    (student) => student.rank === 1
  );

  return (
    <div className="space-y-4">

      {/* Result Information */}
      <section className="rounded-2xl border border-border bg-surface p-4">

        <div className="flex flex-wrap items-start justify-between gap-3">

          <div className="min-w-0">

            <h2 className="break-words text-base font-semibold text-heading sm:text-lg">

              {result.topic}

            </h2>

            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">

              <CalendarDays size={14} />

              {formatDebateDate(result.debateDate)}

            </p>

          </div>

          <span
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
              published
                ? "bg-success/10 text-heading"
                : "bg-primary-soft text-primary"
            }`}
          >

            {published
              ? "Published"
              : "Result Preview"}

          </span>

        </div>

        {/* Compact Attendance Summary */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">

          <ResultStat
            title="Participants"
            value={result.totalParticipants}
            icon={Users}
          />

          <ResultStat
            title="Present"
            value={result.totalPresent}
            icon={UserCheck}
            color="text-success"
          />

          <ResultStat
            title="Absent"
            value={result.totalAbsent}
            icon={UserX}
            color="text-danger"
          />

        </div>

      </section>

      {/* Winner and Best Speaker */}
      <div className="grid items-start gap-4 xl:grid-cols-2">

        <TeamComparison
          result={result}
        />

        <BestSpeakers
          students={bestSpeakers}
        />

      </div>

      {/* Student Rankings */}
      <IndividualRankings
        rankings={rankings}
      />

      {/* Publication Information */}
      {published && result.publishedAt && (

        <div className="flex items-start gap-2 rounded-xl border border-border bg-surface px-3 py-2.5">

          <CircleCheck
            size={18}
            className="shrink-0 text-success"
          />

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">

            <span>

              Published on{" "}

              {new Date(
                result.publishedAt
              ).toLocaleString("en-IN")}

            </span>

            {result.publishedBy?.name && (

              <span>

                By {result.publishedBy.name}

              </span>

            )}

          </div>

        </div>

      )}

    </div>
  );
}
