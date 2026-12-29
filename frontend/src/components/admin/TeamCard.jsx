import {
  Users,
  ArrowLeftRight,
  UserRound,
  LockKeyhole,
  ChartNoAxesCombined,
} from "lucide-react";

import SharedStudentAvatar from "../common/SharedStudentAvatar";

export default function TeamCard({
  team,
  members = [],
  selected,
  onSelect,
  disabled = false,
}) {
  const isTeamA = team === "A";

  const colors = isTeamA
    ? {
        text: "text-blue-600",
        background: "bg-blue-500/10",
        selected: "border-blue-500 bg-blue-500/10",
      }
    : {
        text: "text-primary",
        background: "bg-primary/10",
        selected: "border-primary bg-primary/10",
      };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

      {/* Team Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">

        <div className="flex items-center gap-3">

          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${colors.background} ${colors.text}`}
          >
            <Users size={24} />
          </div>

          <div>

            <h2 className={`text-lg font-bold ${colors.text}`}>
              Team {team}
            </h2>

            <p className="mt-1 text-xs text-muted">
              {isTeamA ? "For the Topic" : "Against the Topic"}
            </p>

          </div>

        </div>

        <span className="rounded-lg bg-background px-3 py-2 text-xs font-medium text-muted">
          {members.length} Students
        </span>

      </div>

      {/* Members */}
      <div className="space-y-3 p-5">

        {members.length === 0 ? (

          <div className="flex min-h-48 flex-col items-center justify-center text-center">

            <UserRound
              size={35}
              className="mb-3 text-muted"
            />

            <p className="text-sm text-muted">
              No students assigned
            </p>

          </div>

        ) : (

          members.map((student, index) => {
            const isSelected =
              selected?.team === team &&
              selected?.id === student._id;

            const performance = student.performance;

            const hasPerformanceHistory =
              Number.isFinite(performance?.averageScore) &&
              performance.debatesPlayed > 0;

            return (
              <button
                type="button"
                key={student._id}
                disabled={disabled}
                aria-pressed={isSelected}
                onClick={() =>
                  onSelect(team, student._id)
                }
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? colors.selected
                    : "border-border bg-background hover:border-primary/40"
                } ${
                  disabled
                    ? "cursor-default"
                    : "cursor-pointer"
                }`}
              >

                {/* Student Number */}
                <span className="shrink-0 text-xs font-medium text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>

                {/* Student Profile Photo */}
                <SharedStudentAvatar
                  studentId={student._id}
                  name={student.name}
                  className="h-10 w-10 shrink-0 text-sm"
                />

                {/* Student Information */}
                <div className="min-w-0 flex-1">

                  <p className="truncate text-sm font-semibold">
                    {student.name}
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    {student.studentId || "Student"}
                  </p>

                  {/* Performance History */}
                  {performance && (

                    <div className="mt-2 flex flex-wrap items-center gap-2">

                      {hasPerformanceHistory ? (

                        <>

                          <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary">

                            <ChartNoAxesCombined size={12} />

                            Avg:{" "}
                            {performance.averageScore.toFixed(2)}
                            /100

                          </span>

                          <span className="text-[10px] text-muted">
                            {performance.debatesPlayed}{" "}
                            {performance.debatesPlayed === 1
                              ? "Result"
                              : "Results"}
                          </span>

                        </>

                      ) : (

                        <span className="rounded-md border border-border bg-surface px-2 py-1 text-[10px] font-medium text-muted">
                          No Performance History
                        </span>

                      )}

                    </div>

                  )}

                  {/* Inactive Status */}
                  {student.isActive === false && (

                    <p className="mt-1 text-xs text-danger">
                      Inactive
                    </p>

                  )}

                </div>

                {/* Swap or Lock Icon */}
                {disabled ? (

                  <LockKeyhole
                    size={15}
                    className="shrink-0 text-muted"
                  />

                ) : (

                  <ArrowLeftRight
                    size={16}
                    className={`shrink-0 ${
                      isSelected
                        ? colors.text
                        : "text-muted"
                    }`}
                  />

                )}

              </button>
            );
          })

        )}

      </div>

    </div>
  );
}