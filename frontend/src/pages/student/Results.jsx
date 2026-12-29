import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Trophy, X } from "lucide-react";

import useStudentData from "../../hooks/useStudentData";

import { getMyResults } from "../../services/studentPortalService";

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

  const [searchParams, setSearchParams] = useSearchParams();

  const focusId = searchParams.get("focus") || "";
  const debateId = searchParams.get("debate") || "";

  const hasSelection = Boolean(focusId || debateId);

  const allResults = state.data?.results || [];

  const results = hasSelection
    ? allResults.filter((result) => {
        const resultDebateId = String(
          result.debate?._id ||
          result.debate ||
          result.debateId ||
          result._id ||
          ""
        );

        return (
          (focusId &&
            String(result._id) === focusId) ||
          (debateId &&
            resultDebateId === debateId)
        );
      })
    : allResults;

  const selectedResultId = hasSelection
    ? results[0]?._id
    : null;

  const clearSelection = () => {
    const params = new URLSearchParams(searchParams);

    params.delete("focus");
    params.delete("q");
    params.delete("debate");

    setSearchParams(params, { replace: true });
  };

  // Scroll to selected result
  useEffect(() => {
    if (
      !selectedResultId ||
      state.loading ||
      state.error
    ) return;

    const frame = requestAnimationFrame(() => {
      document
        .getElementById(`student-result-${selectedResultId}`)
        ?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
    });

    return () => cancelAnimationFrame(frame);

  }, [selectedResultId, state.loading, state.error]);

  return (
    <div className="space-y-6">

      <PageHeader
        title="My Results"
        description="View your officially published debate results."
        onRefresh={state.refresh}
      />

      {/* Global Search Selection */}
      {hasSelection && (
        <section className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3">

          <p className="text-xs font-semibold text-primary">
            Showing selected debate result
          </p>

          <button
            type="button"
            onClick={clearSelection}
            className="flex items-center gap-1.5 text-xs font-semibold text-primary"
          >
            <X size={16} />
            Clear selection
          </button>

        </section>
      )}

      <DataState {...state}>

        {results.length ? (
          <div className="grid items-start gap-4 xl:grid-cols-2">

            {results.map((result) => (
              <div
                key={result._id}
                id={`student-result-${result._id}`}
                className={`min-w-0 rounded-2xl ${
                  hasSelection
                    ? "ring-2 ring-primary"
                    : ""
                }`}
              >

                <Card>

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

                    <Trophy
                      size={25}
                      className="text-primary"
                    />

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
                      [
                        "My Score",
                        `${result.totalScore ?? "—"}/100`,
                      ],
                      ["Grade", result.grade ?? "—"],
                      [
                        "Rank",
                        result.rank == null
                          ? "—"
                          : `#${result.rank}`,
                      ],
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
                      <p className="text-xs">
                        Team A Average
                      </p>

                      <p className="mt-1 font-bold">
                        {result.teamA?.averageScore ?? "—"}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#f8eee7] p-3 text-primary">
                      <p className="text-xs">
                        Team B Average
                      </p>

                      <p className="mt-1 font-bold">
                        {result.teamB?.averageScore ?? "—"}
                      </p>
                    </div>

                  </div>

                  <p className="mt-4 text-xs text-muted">
                    Your Team: {result.myTeam} · Published{" "}
                    {formatDate(result.publishedAt)}
                  </p>

                </Card>

              </div>
            ))}

          </div>
        ) : (
          <EmptyState
            title={
              hasSelection
                ? "Selected Result Not Found"
                : "No Published Results"
            }
            description={
              hasSelection
                ? "Clear your selection to view available results."
                : "Results will appear after the administrator publishes them."
            }
          />
        )}

      </DataState>

    </div>
  );
}