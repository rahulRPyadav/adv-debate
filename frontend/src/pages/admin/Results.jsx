import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
  Trophy,
  ChartNoAxesCombined,
  History,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Send,
  CircleCheck,
  X,
} from "lucide-react";

import toast from "react-hot-toast";

import ResultDetails from "../../components/admin/ResultDetails";
import Leaderboard from "../../components/admin/Leaderboard";
import ResultHistory from "../../components/admin/ResultHistory";

import { getDebates } from "../../services/debateService";

import {
  previewResult,
  publishResult,
} from "../../services/resultService";

const tabs = [
  {
    id: "results",
    label: "Debate Results",
    icon: Trophy,
  },
  {
    id: "leaderboard",
    label: "Leaderboard",
    icon: ChartNoAxesCombined,
  },
  {
    id: "history",
    label: "Result History",
    icon: History,
  },
];

export default function Results() {
  const [searchParams, setSearchParams] = useSearchParams();

  const globalDebateId =
    searchParams.get("debate") || "";

  const [activeTab, setActiveTab] = useState("results");

  const [debates, setDebates] = useState([]);
  const [debateId, setDebateId] = useState(globalDebateId);

  const [result, setResult] = useState(null);
  const [published, setPublished] = useState(false);

  const [loading, setLoading] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [error, setError] = useState("");
  const [previewError, setPreviewError] = useState("");

  const [confirmPublish, setConfirmPublish] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Global Search integration
  useEffect(() => {
    if (
      !globalDebateId ||
      publishing ||
      confirmPublish
    ) return;

    setActiveTab("results");
    setDebateId(globalDebateId);

  }, [globalDebateId, publishing, confirmPublish]);

  const clearGlobalSelection = () => {
    const params = new URLSearchParams(searchParams);

    params.delete("focus");
    params.delete("q");
    params.delete("debate");

    setSearchParams(params, { replace: true });
  };

  // Fetch completed debates
  const fetchDebates = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getDebates();

      const completedDebates = (
        response.debates || []
      ).filter(
        (debate) => debate.status === "completed"
      );

      setDebates(completedDebates);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to load debates"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDebates();
  }, []);

  // Generate result preview
  useEffect(() => {
    let cancelled = false;

    setResult(null);
    setPublished(false);
    setPreviewError("");

    if (!debateId) {
      setPreviewLoading(false);
      return;
    }

    const fetchPreview = async () => {
      try {
        setPreviewLoading(true);

        const response = await previewResult(debateId);

        if (cancelled) return;

        setResult(response.result);
        setPublished(Boolean(response.published));

      } catch (error) {
        if (!cancelled) {
          setPreviewError(
            error.response?.data?.message ||
              "Unable to generate result"
          );
        }
      } finally {
        if (!cancelled) {
          setPreviewLoading(false);
        }
      }
    };

    fetchPreview();

    return () => {
      cancelled = true;
    };

  }, [debateId, reloadKey]);

  // Close confirmation modal with Escape
  useEffect(() => {
    if (!confirmPublish) return;

    const handleEscape = (event) => {
      if (
        event.key === "Escape" &&
        !publishing
      ) {
        setConfirmPublish(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () =>
      window.removeEventListener("keydown", handleEscape);

  }, [confirmPublish, publishing]);

  // Publish final result
  const handlePublish = async () => {
    if (
      !debateId ||
      !result ||
      published ||
      publishing ||
      previewLoading ||
      String(result.debate) !== debateId
    ) {
      return;
    }

    try {
      setPublishing(true);

      const response = await publishResult(debateId);

      setResult(response.result);
      setPublished(true);
      setConfirmPublish(false);

      toast.success(
        response.message ||
          "Result published successfully"
      );

      setReloadKey((prev) => prev + 1);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to publish result"
      );

      if (error.response?.status === 409) {
        setConfirmPublish(false);
        setReloadKey((prev) => prev + 1);
      }

    } finally {
      setPublishing(false);
    }
  };

  const handleDebateChange = (event) => {
    setResult(null);
    setPublished(false);
    setPreviewError("");
    setConfirmPublish(false);

    clearGlobalSelection();

    setDebateId(event.target.value);
  };

  const handleTabChange = (tab) => {
    if (publishing || confirmPublish) return;

    clearGlobalSelection();
    setActiveTab(tab);

    if (tab === "results") {
      fetchDebates();
      setReloadKey((prev) => prev + 1);
    }
  };

  const currentResult =
    result &&
    String(result.debate) === debateId
      ? result
      : null;

  return (
    <div className="space-y-7">

      {/* Page Header */}
      <section>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Results & Leaderboard
        </h1>

        <p className="mt-2 text-sm text-muted">
          Discover winners, celebrate achievements and track student rankings.
        </p>

      </section>

      {/* Navigation Tabs */}
      <section className="flex gap-2 overflow-x-auto rounded-2xl border border-border bg-white p-2">

        {tabs.map((tab) => {
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              disabled={publishing || confirmPublish}
              onClick={() => handleTabChange(tab.id)}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${
                activeTab === tab.id
                  ? "bg-[#f8eee7] text-primary"
                  : "text-muted hover:bg-background"
              }`}
            >
              <Icon size={18} />

              {tab.label}
            </button>
          );
        })}

      </section>

      {/* Overall Leaderboard */}
      {activeTab === "leaderboard" && (
        <Leaderboard />
      )}

      {/* Result History */}
      {activeTab === "history" && (
        <ResultHistory />
      )}

      {/* Debate Results */}
      {activeTab === "results" && (

        <>

          {/* Global Search Selection */}
          {globalDebateId && (
            <section className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-5 py-3">

              <p className="text-xs font-semibold text-primary">
                Showing selected debate result
              </p>

              <button
                type="button"
                disabled={publishing || confirmPublish}
                onClick={() => {
                  clearGlobalSelection();
                  setDebateId("");
                }}
                className="flex items-center gap-1.5 text-xs font-semibold text-primary"
              >
                <X size={16} />

                Clear selection
              </button>

            </section>
          )}

          {/* Debate Selection */}
          <section className="rounded-2xl border border-border bg-white p-5">

            <label
              htmlFor="result-debate"
              className="mb-3 block text-sm font-semibold"
            >
              Select Completed Debate
            </label>

            {loading ? (

              <div className="flex items-center gap-3 text-sm text-muted">

                <LoaderCircle
                  size={20}
                  className="animate-spin text-primary"
                />

                Loading debates...

              </div>

            ) : error ? (

              <div>

                <p className="text-sm text-danger">
                  {error}
                </p>

                <button
                  onClick={fetchDebates}
                  className="mt-3 text-sm font-medium text-primary"
                >
                  Try Again
                </button>

              </div>

            ) : (

              <div className="flex gap-3">

                <select
                  id="result-debate"
                  value={debateId}
                  disabled={publishing || confirmPublish}
                  onChange={handleDebateChange}
                  className="min-w-0 flex-1 rounded-xl border border-border bg-white px-4 py-3.5 text-sm outline-none focus:border-primary"
                >

                  <option value="">
                    Choose a completed debate
                  </option>

                  {debates.map((debate) => (

                    <option
                      key={debate._id}
                      value={debate._id}
                    >
                      {debate.topic} — {debate.date}
                    </option>

                  ))}

                </select>

                <button
                  disabled={
                    previewLoading ||
                    publishing ||
                    confirmPublish
                  }
                  aria-label="Refresh result preview"
                  onClick={() => {
                    fetchDebates();
                    setReloadKey((prev) => prev + 1);
                  }}
                  className="rounded-xl border border-border p-3 text-muted hover:bg-background disabled:opacity-50"
                >

                  <RefreshCw
                    size={18}
                    className={
                      previewLoading
                        ? "animate-spin"
                        : ""
                    }
                  />

                </button>

              </div>

            )}

            {!loading &&
              !error &&
              debates.length === 0 && (

              <p className="mt-3 text-sm text-muted">
                Complete a debate to generate its result.
              </p>

            )}

          </section>

          {/* Empty State */}
          {!debateId && !loading && (

            <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-border bg-white p-6 text-center">

              <div className="mb-4 rounded-2xl bg-[#f8eee7] p-5 text-primary">
                <Trophy size={40} />
              </div>

              <h2 className="text-lg font-semibold">
                Ready to Generate Results?
              </h2>

              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                Select a completed debate to calculate
                the winning team, best speakers and
                individual student rankings.
              </p>

            </div>

          )}

          {/* Loading */}
          {previewLoading && (

            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-border bg-white">

              <LoaderCircle
                size={32}
                className="animate-spin text-primary"
              />

              <p className="mt-3 text-sm text-muted">
                Generating result...
              </p>

            </div>

          )}

          {/* Validation Errors */}
          {previewError && (

            <div className="flex items-start gap-3 rounded-2xl border border-orange-100 bg-orange-50 p-5">

              <AlertCircle
                size={24}
                className="shrink-0 text-orange-700"
              />

              <div>

                <h3 className="font-semibold text-orange-700">
                  Result Not Available
                </h3>

                <p className="mt-2 text-sm text-orange-700">
                  {previewError}
                </p>

                <button
                  onClick={() =>
                    setReloadKey((prev) => prev + 1)
                  }
                  className="mt-3 text-sm font-semibold text-orange-700"
                >
                  Try Again
                </button>

              </div>

            </div>

          )}

          {/* Result Details */}
          {currentResult && !previewLoading && (

            <>

              <ResultDetails
                result={currentResult}
                published={published}
              />

              {/* Publish Action */}
              <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-white p-5 sm:flex-row sm:items-center">

                <div>

                  <h3 className="font-semibold">
                    {published
                      ? "Result Successfully Published"
                      : "Publish Final Result"}
                  </h3>

                  <p className="mt-2 text-sm text-muted">
                    {published
                      ? "This result is included in the overall leaderboard."
                      : "Review the result before publishing it permanently."}
                  </p>

                </div>

                <button
                  disabled={published || publishing}
                  onClick={() => setConfirmPublish(true)}
                  className={`flex w-full shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold sm:w-auto ${
                    published
                      ? "bg-green-50 text-success"
                      : "bg-primary text-white hover:bg-primary-hover"
                  }`}
                >

                  {published ? (
                    <CircleCheck size={18} />
                  ) : (
                    <Send size={18} />
                  )}

                  {published
                    ? "Published"
                    : "Publish Result"}

                </button>

              </section>

            </>

          )}

        </>

      )}

      {/* Publish Confirmation Modal */}
      {confirmPublish && currentResult && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!publishing) {
              setConfirmPublish(false);
            }
          }}
        >

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >

            <div className="flex items-start justify-between">

              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f8eee7] text-primary">
                <Send size={23} />
              </div>

              <button
                disabled={publishing}
                aria-label="Close confirmation"
                onClick={() => setConfirmPublish(false)}
                className="rounded-lg p-2 text-muted hover:bg-background"
              >
                <X size={20} />
              </button>

            </div>

            <h2
              id="publish-title"
              className="mt-4 text-xl font-bold"
            >
              Publish Debate Result?
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-muted">
              The result will be saved permanently
              and included in the overall leaderboard.
              Published results cannot currently be edited.
            </p>

            <div className="mt-5 rounded-xl bg-background p-4">

              <p className="font-semibold">
                {currentResult.topic}
              </p>

              <p className="mt-2 text-sm text-primary">
                {currentResult.winner === "draw"
                  ? "Result: Draw"
                  : `Winner: Team ${currentResult.winner}`}
              </p>

              <p className="mt-1 text-xs text-muted">
                {currentResult.totalPresent} evaluated students
              </p>

            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">

              <button
                disabled={publishing}
                onClick={() => setConfirmPublish(false)}
                className="rounded-xl border border-border px-4 py-3 text-sm font-medium hover:bg-background"
              >
                Cancel
              </button>

              <button
                autoFocus
                disabled={publishing}
                onClick={handlePublish}
                className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
              >

                {publishing ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <Send size={17} />
                )}

                {publishing
                  ? "Publishing..."
                  : "Publish Result"}

              </button>

            </div>

          </section>

        </div>

      )}

    </div>
  );
}