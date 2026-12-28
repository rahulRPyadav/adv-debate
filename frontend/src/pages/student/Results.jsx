import { Trophy } from "lucide-react";

import useStudentData from "../../hooks/useStudentData";

import {
  getMyResults,
} from "../../services/studentPortalService";

import {
  PageHeader,
  DataState,
  Card,
  EmptyState,
  StatusBadge,
  formatDate,
} from "../../components/student/PortalUI";

export default function Results() {
  const state = useStudentData(getMyResults);

  const results = state.data?.results || [];

  return (
    <div className="space-y-6">

      <PageHeader
        title="My Results"
        description="View your officially published debate results."
        onRefresh={state.refresh}
      />

      <DataState {...state}>

        {results.length ? (
          <div className="grid items-start gap-4 xl:grid-cols-2">

            {results.map((result) => (
              <Card key={result._id}>

                <div className="flex items-start justify-between gap-3">

                  <div>
                    <h3 className="font-semibold">
                      {result.topic}
                    </h3>

                    <p className="mt-2 text-xs text-muted">
                      {formatDate(result.date)}
                    </p>
                  </div>

                  <StatusBadge status={result.outcome} />

                </div>

                <div className="mt-5 flex items-center gap-3 rounded-xl bg-[#f8eee7] p-4">

                  <Trophy size={25} className="text-primary" />

                  <div>
                    <p className="text-xs text-muted">
                      Debate Result
                    </p>

                    <p className="font-semibold text-primary">
                      {result.winner === "draw"
                        ? "Draw"
                        : ["A", "B"].includes(result.winner)
                        ? `Team ${result.winner} Wins`
                        : "Result unavailable"}
                    </p>
                  </div>

                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">

                  {[
                    ["My Score", `${result.totalScore ?? "—"}/100`],
                    ["Grade", result.grade ?? "—"],
                    ["Rank", result.rank == null ? "—" : `#${result.rank}`],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl bg-background p-3"
                    >
                      <p className="text-xs text-muted">
                        {label}
                      </p>

                      <p className="mt-2 text-lg font-bold">
                        {value}
                      </p>
                    </div>
                  ))}

                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">

                  <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                    <p className="text-xs">Team A Average</p>
                    <p className="mt-1 font-bold">
                      {result.teamA?.averageScore ?? "—"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#f8eee7] p-3 text-primary">
                    <p className="text-xs">Team B Average</p>
                    <p className="mt-1 font-bold">
                      {result.teamB?.averageScore ?? "—"}
                    </p>
                  </div>

                </div>

                <p className="mt-4 text-xs text-muted">
                  Your Team: {result.myTeam} · Published {formatDate(result.publishedAt)}
                </p>

              </Card>
            ))}

          </div>
        ) : (
          <EmptyState
            title="No Published Results"
            description="Results will appear after the administrator publishes them."
          />
        )}

      </DataState>

    </div>
  );
}