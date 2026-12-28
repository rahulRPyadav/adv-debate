import { useEffect, useState } from "react";

import {
  Search,
  RefreshCw,
  LoaderCircle,
  Inbox,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import {
  getEvaluationHistory,
} from "../../services/evaluationService";

import {
  evaluationCriteria,
  calculateGrade,
  formatDebateDate,
} from "../../utils/evaluationUtils";

export default function EvaluationHistory() {
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState("all");
  const [expanded, setExpanded] = useState(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getEvaluationHistory();

      setEvaluations(response.evaluations || []);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to load evaluation history"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const filteredEvaluations = evaluations.filter(
    (item) => {
      const query = search.trim().toLowerCase();

      const matchesSearch = [
        item.student?.name,
        item.student?.studentId,
        item.debate?.topic,
      ].some((value) =>
        (value || "").toLowerCase().includes(query)
      );

      const matchesGrade =
        grade === "all" || item.grade === grade;

      return matchesSearch && matchesGrade;
    }
  );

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
            placeholder="Search student or debate..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            className="w-full rounded-xl border border-border py-3 pl-10 pr-4 text-sm outline-none focus:border-primary"
          />

        </div>

        <select
          value={grade}
          onChange={(event) =>
            setGrade(event.target.value)
          }
          className="rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none"
        >

          <option value="all">All Grades</option>

          {["A+", "A", "B+", "B", "C", "D"].map(
            (item) => (
              <option key={item} value={item}>
                Grade {item}
              </option>
            )
          )}

        </select>

        <button
          onClick={fetchHistory}
          disabled={loading}
          aria-label="Refresh evaluations"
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
            onClick={fetchHistory}
            className="mt-3 text-sm font-medium text-primary"
          >
            Try Again
          </button>

        </div>

      ) : filteredEvaluations.length === 0 ? (

        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-border bg-white p-6 text-center">

          <Inbox
            size={38}
            className="mb-4 text-muted"
          />

          <h3 className="font-semibold">
            No Evaluations Found
          </h3>

          <p className="mt-2 text-sm text-muted">
            Saved evaluations will appear here.
          </p>

        </div>

      ) : (

        filteredEvaluations.map((item) => {

          const gradeData = calculateGrade(
            item.totalScore
          );

          return (

            <article
              key={item._id}
              className="rounded-2xl border border-border bg-white p-5 shadow-sm"
            >

              <div className="flex items-start gap-3">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f8eee7] font-bold text-primary">
                  {item.student?.name?.charAt(0) || "S"}
                </div>

                <div className="min-w-0 flex-1">

                  <h3 className="font-semibold">
                    {item.student?.name}
                  </h3>

                  <p className="mt-1 text-xs text-muted">
                    {item.student?.studentId}
                    {" · "}Team {item.team}
                  </p>

                  <p className="mt-2 break-words text-sm">
                    {item.debate?.topic}
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    {formatDebateDate(item.debate?.date)}
                  </p>

                </div>

                <div className="shrink-0 text-right">

                  <p className="text-2xl font-bold text-primary">
                    {item.totalScore}
                    <span className="text-xs text-muted">
                      /100
                    </span>
                  </p>

                  <span
                    className={`mt-2 inline-block rounded-lg px-3 py-1 text-xs font-semibold ${gradeData.color}`}
                  >
                    Grade {item.grade}
                  </span>

                </div>

              </div>

              <button
                onClick={() =>
                  setExpanded(
                    expanded === item._id
                      ? null
                      : item._id
                  )
                }
                aria-expanded={expanded === item._id}
                className="mt-5 flex w-full items-center justify-between border-t border-border pt-4 text-sm font-medium text-primary"
              >

                View Evaluation Details

                {expanded === item._id ? (
                  <ChevronUp size={18} />
                ) : (
                  <ChevronDown size={18} />
                )}

              </button>

              {expanded === item._id && (

                <div className="mt-5 space-y-5">

                  {/* Skill Scores */}
                  {evaluationCriteria.map((criterion) => (

                    <div key={criterion.key}>

                      <div className="flex justify-between text-sm">

                        <span>{criterion.label}</span>

                        <span className="font-semibold">
                          {item.scores[criterion.key]}/20
                        </span>

                      </div>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-background">

                        <div
                          className="h-full rounded-full bg-primary"
                          style={{
                            width: `${
                              item.scores[criterion.key] * 5
                            }%`,
                          }}
                        />

                      </div>

                    </div>

                  ))}

                  {/* Feedback */}
                  {[
                    ["Strengths", item.strengths],
                    ["Areas for Improvement", item.improvements],
                    ["Overall Feedback", item.feedback],
                  ].map(([label, value]) => (

                    <div
                      key={label}
                      className="rounded-xl bg-background p-4"
                    >

                      <h4 className="text-sm font-semibold">
                        {label}
                      </h4>

                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
                        {value || "No feedback provided"}
                      </p>

                    </div>

                  ))}

                  <p className="text-xs text-muted">
                    Evaluated by:{" "}
                    {item.evaluatedBy?.name || "Administrator"}
                    {" · "}
                    {new Date(item.evaluatedAt)
                      .toLocaleString("en-IN")}
                  </p>

                </div>

              )}

            </article>

          );
        })

      )}

      {!loading && !error && (
        <p className="text-sm text-muted">
          Showing {filteredEvaluations.length} of{" "}
          {evaluations.length} evaluations
        </p>
      )}

    </div>
  );
}