import { useEffect, useState } from "react";

import {
  Search,
  Trophy,
  History,
  LoaderCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Inbox,
} from "lucide-react";

import {
  getResults,
} from "../../services/resultService";

import {
  formatDebateDate,
} from "../../utils/evaluationUtils";

import ResultDetails from "./ResultDetails";

const winnerNames = {
  A: "Team A — For",
  B: "Team B — Against",
  draw: "Draw",
};

export default function ResultHistory() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [winner, setWinner] = useState("all");
  const [expanded, setExpanded] = useState(null);

  const fetchResults = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getResults();

      setResults(response.results || []);

    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to load published results"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, []);

  const filteredResults = results.filter((result) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      result.topic.toLowerCase().includes(query) ||
      result.rankings.some((student) =>
        student.name.toLowerCase().includes(query)
      );

    const matchesWinner =
      winner === "all" ||
      result.winner === winner;

    return matchesSearch && matchesWinner;
  });

  return (
    <div className="space-y-5">

      {/* Filters */}
      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 sm:flex-row">

        <div className="relative flex-1">

          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            type="search"
            placeholder="Search debate or student..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            className="w-full rounded-xl border border-border py-3 pl-10 pr-4 text-sm outline-none focus:border-primary"
          />

        </div>

        <select
          value={winner}
          onChange={(event) =>
            setWinner(event.target.value)
          }
          className="rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none"
        >

          <option value="all">All Results</option>
          <option value="A">Team A Won</option>
          <option value="B">Team B Won</option>
          <option value="draw">Draw</option>

        </select>

        <button
          onClick={fetchResults}
          disabled={loading}
          aria-label="Refresh result history"
          className="rounded-xl border border-border p-3 text-muted hover:bg-background"
        >

          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />

        </button>

      </section>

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
            onClick={fetchResults}
            className="mt-3 text-sm font-medium text-primary"
          >
            Try Again
          </button>

        </div>

      ) : filteredResults.length === 0 ? (

        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-border bg-white p-6 text-center">

          <Inbox
            size={38}
            className="mb-4 text-muted"
          />

          <h3 className="font-semibold">
            No Results Found
          </h3>

          <p className="mt-2 text-sm text-muted">
            Published debate results will appear here.
          </p>

        </div>

      ) : (

        filteredResults.map((result) => (

          <article
            key={result._id}
            className="rounded-2xl border border-border bg-white p-5"
          >

            <div className="flex items-start gap-4">

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f8eee7] text-primary">

                <Trophy size={24} />

              </div>

              <div className="min-w-0 flex-1">

                <h3 className="break-words font-semibold">
                  {result.topic}
                </h3>

                <p className="mt-2 text-xs text-muted">
                  {formatDebateDate(result.debateDate)}
                </p>

                <p className="mt-2 text-sm font-medium text-primary">

                  {result.winner === "draw"
                    ? "Debate Draw"
                    : `Winner: ${winnerNames[result.winner]}`}

                </p>

                <p className="mt-2 text-xs text-muted">
                  {result.totalPresent} evaluated students
                </p>

              </div>

              <span className="rounded-lg bg-green-50 px-2 py-1 text-xs font-semibold text-success">
                Published
              </span>

            </div>

            {/* Team Score Summary */}
            <div className="mt-5 grid grid-cols-2 gap-3">

              <div className="rounded-xl bg-background p-3">

                <p className="text-xs text-muted">
                  Team A
                </p>

                <p className="mt-1 text-xl font-bold text-primary">
                  {result.teamA.averageScore}
                </p>

              </div>

              <div className="rounded-xl bg-background p-3">

                <p className="text-xs text-muted">
                  Team B
                </p>

                <p className="mt-1 text-xl font-bold text-primary">
                  {result.teamB.averageScore}
                </p>

              </div>

            </div>

            <button
              onClick={() =>
                setExpanded(
                  expanded === result._id
                    ? null
                    : result._id
                )
              }
              aria-expanded={expanded === result._id}
              className="mt-5 flex w-full items-center justify-between border-t border-border pt-4 text-sm font-medium text-primary"
            >

              <span className="flex items-center gap-2">

                <History size={17} />

                View Complete Result

              </span>

              {expanded === result._id ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}

            </button>

            {expanded === result._id && (

              <div className="mt-5">

                <ResultDetails
                  result={result}
                  published={true}
                />

              </div>

            )}

          </article>

        ))

      )}

      {!loading && !error && (

        <p className="text-sm text-muted">

          Showing {filteredResults.length} of{" "}
          {results.length} published results

        </p>

      )}

    </div>
  );
}