
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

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
  Download,
  X,
} from "lucide-react";

import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";

import ResultDetails from "../../components/admin/ResultDetails";
import Leaderboard from "../../components/admin/Leaderboard";
import ResultHistory from "../../components/admin/ResultHistory";

import { getDebates } from "../../services/debateService";

import {
  previewResult,
  publishResult,
} from "../../services/resultService";

import {
  getDebateReport,
} from "../../services/reportService";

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
    label: "History",
    icon: History,
  },
];

const getId = (value) =>
  typeof value === "object" && value !== null
    ? String(value._id ?? "")
    : String(value ?? "");

// ==========================================
// MAIN RESULTS PAGE
// ==========================================

export default function Results() {
  const { user } = useAuth();

  const [searchParams, setSearchParams] =
    useSearchParams();

  const globalDebateId =
    searchParams.get("debate") || "";

  const [activeTab, setActiveTab] =
    useState("results");

  const [debates, setDebates] =
    useState([]);

  const [debateId, setDebateId] =
    useState(globalDebateId);

  const [result, setResult] =
    useState(null);

  const [published, setPublished] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [previewLoading, setPreviewLoading] =
    useState(false);

  const [publishing, setPublishing] =
    useState(false);

  const [downloading, setDownloading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [previewError, setPreviewError] =
    useState("");

  const [confirmPublish, setConfirmPublish] =
    useState(false);

  const [reloadKey, setReloadKey] =
    useState(0);

  const publishingRef = useRef(false);

  const downloadingRef = useRef(false);

  const requestRef = useRef(0);

  const busy =
    publishing ||
    downloading ||
    confirmPublish;

  // ==========================================
  // GLOBAL SEARCH INTEGRATION
  // ==========================================

  useEffect(() => {
    if (!globalDebateId || busy) return;

    setActiveTab("results");

    setDebateId(globalDebateId);

  }, [globalDebateId, busy]);

  const clearGlobalSelection = () => {
    const params =
      new URLSearchParams(searchParams);

    params.delete("focus");
    params.delete("q");
    params.delete("debate");

    setSearchParams(params, {
      replace: true,
    });
  };

  // ==========================================
  // FETCH COMPLETED DEBATES
  // ==========================================

  const fetchDebates = useCallback(async () => {
    const requestId = ++requestRef.current;

    try {

      setLoading(true);
      setError("");

      const response = await getDebates();

      if (requestId !== requestRef.current) {
        return;
      }

      const completedDebates = (
        response.debates || []
      ).filter(
        (debate) =>
          debate.status === "completed"
      );

      setDebates(completedDebates);

    } catch (error) {

      if (requestId === requestRef.current) {

        setError(
          error.response?.data?.message ||
            "Unable to load debates"
        );

      }

    } finally {

      if (requestId === requestRef.current) {
        setLoading(false);
      }

    }
  }, []);

  useEffect(() => {
    fetchDebates();

    return () => {
      requestRef.current += 1;
    };

  }, [fetchDebates]);

  // ==========================================
  // GENERATE RESULT PREVIEW
  // ==========================================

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

        const response =
          await previewResult(debateId);

        if (cancelled) return;

        setResult(response.result);

        setPublished(
          Boolean(response.published)
        );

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

  // ==========================================
  // CLOSE CONFIRMATION ON ESCAPE
  // ==========================================

  useEffect(() => {
    if (!confirmPublish) return;

    const handleEscape = (event) => {
      if (
        event.key === "Escape" &&
        !publishingRef.current
      ) {
        setConfirmPublish(false);
      }
    };

    window.addEventListener(
      "keydown",
      handleEscape
    );

    return () =>
      window.removeEventListener(
        "keydown",
        handleEscape
      );

  }, [confirmPublish]);

  const currentResult =
    result &&
    getId(result.debate) === debateId
      ? result
      : null;

  // ==========================================
  // PUBLISH FINAL RESULT
  // ==========================================

  const handlePublish = async () => {
    if (
      !debateId ||
      !currentResult ||
      published ||
      previewLoading ||
      publishingRef.current ||
      downloadingRef.current
    ) {
      return;
    }

    publishingRef.current = true;

    try {

      setPublishing(true);

      const response =
        await publishResult(debateId);

      setResult(response.result);

      setPublished(true);

      setConfirmPublish(false);

      toast.success(
        response.message ||
          "Result published successfully"
      );

      setReloadKey(
        (previous) => previous + 1
      );

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
          "Unable to publish result"
      );

      if (error.response?.status === 409) {

        setConfirmPublish(false);

        setReloadKey(
          (previous) => previous + 1
        );

      }

    } finally {

      publishingRef.current = false;

      setPublishing(false);

    }
  };

  // ==========================================
  // DOWNLOAD PUBLISHED DEBATE REPORT
  // ==========================================

  const handleDownload = async () => {
    if (
      !currentResult ||
      !published ||
      previewLoading ||
      downloadingRef.current ||
      publishingRef.current
    ) {
      return;
    }

    downloadingRef.current = true;

    try {

      setDownloading(true);

      const report =
        await getDebateReport(debateId);

      const { generatePDF } = await import(
        "../../utils/pdfGenerator"
      );

      await generatePDF(report, user?.name);

      toast.success(
        "PDF generated successfully"
      );

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to download PDF"
      );

    } finally {

      downloadingRef.current = false;

      setDownloading(false);

    }
  };

  // ==========================================
  // DEBATE SELECTION
  // ==========================================

  const handleDebateChange = (event) => {
    if (busy) return;

    const value = event.target.value;

    if (value === debateId) return;

    setResult(null);
    setPublished(false);
    setPreviewError("");
    setConfirmPublish(false);

    setPreviewLoading(Boolean(value));

    clearGlobalSelection();

    setDebateId(value);
  };

  // ==========================================
  // TAB CHANGE
  // ==========================================

  const handleTabChange = (tab) => {
    if (busy || tab === activeTab) return;

    clearGlobalSelection();

    setActiveTab(tab);

    if (tab === "results") {

      fetchDebates();

      setReloadKey(
        (previous) => previous + 1
      );

    }
  };

  // ==========================================
  // REFRESH
  // ==========================================

  const handleRefresh = () => {
    if (busy || previewLoading || loading) {
      return;
    }

    fetchDebates();

    setReloadKey(
      (previous) => previous + 1
    );
  };

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="w-full min-w-0 space-y-4">

      {/* Compact Header */}
      <header>

        <h1 className="text-xl font-bold tracking-tight text-heading sm:text-2xl">
          Results & Leaderboard
        </h1>

        <p className="mt-1 text-xs text-muted sm:text-sm">
          Review debate results and student rankings.
        </p>

      </header>

      {/* Navigation Tabs */}
      <nav
        aria-label="Result sections"
        className="flex gap-1 rounded-xl border border-border bg-surface p-1.5"
      >

        {tabs.map(({ id, label, icon: Icon }) => (

          <button
            key={id}
            type="button"
            disabled={busy}
            aria-pressed={activeTab === id}
            onClick={() => handleTabChange(id)}
            className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-[11px] font-medium transition sm:gap-2 sm:text-sm ${
              activeTab === id
                ? "bg-primary-soft text-primary"
                : "text-muted hover:bg-background hover:text-heading"
            }`}
          >

            <Icon
              size={17}
              className="shrink-0"
            />

            {label}

          </button>

        ))}

      </nav>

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

            <section className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary-soft px-3.5 py-2.5">

              <p className="text-xs font-medium text-primary">
                Showing selected debate result
              </p>

              <button
                type="button"
                disabled={busy}
                onClick={() => {

                  clearGlobalSelection();

                  setDebateId("");

                }}
                className="flex items-center gap-1.5 text-xs font-semibold text-primary"
              >

                <X size={15} />

                Clear selection

              </button>

            </section>

          )}

          {/* Compact Debate Selector */}
          <section className="rounded-2xl border border-border bg-surface p-4">

            <label
              htmlFor="result-debate"
              className="mb-2 block text-xs font-semibold text-heading sm:text-sm"
            >
              Select Completed Debate
            </label>

            {loading ? (

              <div className="flex items-center gap-2 py-2 text-sm text-muted">

                <LoaderCircle
                  size={18}
                  className="animate-spin text-primary"
                />

                Loading debates...

              </div>

            ) : error ? (

              <div role="alert">

                <p className="text-sm text-danger">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={fetchDebates}
                  className="mt-2 text-xs font-semibold text-primary"
                >
                  Try Again
                </button>

              </div>

            ) : (

              <div className="flex items-center gap-2">

                <select
                  id="result-debate"
                  value={debateId}
                  disabled={busy}
                  onChange={handleDebateChange}
                  className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm text-heading outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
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
                  type="button"
                  disabled={
                    busy ||
                    loading ||
                    previewLoading
                  }
                  aria-label="Refresh result preview"
                  title="Refresh result preview"
                  onClick={handleRefresh}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border text-muted transition hover:bg-background hover:text-primary disabled:opacity-50"
                >

                  <RefreshCw
                    size={17}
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

                <p className="mt-2 text-xs text-muted">
                  Complete a debate to generate its result.
                </p>

              )}

          </section>

          {/* Empty State */}
          {!debateId &&
            !loading &&
            !error && (

              <div className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-surface p-5 text-center">

                <div className="rounded-xl bg-primary-soft p-3 text-primary">

                  <Trophy size={27} />

                </div>

                <h2 className="text-sm font-semibold text-heading">
                  Select a Completed Debate
                </h2>

                <p className="max-w-sm text-xs leading-relaxed text-muted">
                  View the winning team, best speakers
                  and individual student rankings.
                </p>

              </div>

            )}

          {/* Preview Loading */}
          {previewLoading && (

            <div
              role="status"
              className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-surface"
            >

              <LoaderCircle
                size={28}
                className="animate-spin text-primary"
              />

              <p className="text-xs text-muted">
                Generating result...
              </p>

            </div>

          )}

          {/* Validation Errors */}
          {previewError && (

            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-danger/20 bg-danger/10 p-4"
            >

              <AlertCircle
                size={21}
                className="shrink-0 text-danger"
              />

              <div>

                <h3 className="text-sm font-semibold text-heading">
                  Result Not Available
                </h3>

                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {previewError}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setReloadKey(
                      (previous) => previous + 1
                    )
                  }
                  className="mt-2 text-xs font-semibold text-primary"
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

              {/* Publish and Download Actions */}
              <section className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center">

                <div className="min-w-0">

                  <div className="flex items-center gap-2">

                    {published && (

                      <CircleCheck
                        size={17}
                        className="text-success"
                      />

                    )}

                    <h3 className="text-sm font-semibold text-heading">

                      {published
                        ? "Result Published"
                        : "Publish Final Result"}

                    </h3>

                  </div>

                  <p className="mt-1 text-xs text-muted">

                    {published
                      ? "Included in the overall leaderboard."
                      : "Review rankings before publishing the final result."}

                  </p>

                </div>

                <div className="flex flex-wrap items-center gap-2">

                  {published ? (

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleDownload}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-heading transition hover:border-primary hover:text-primary disabled:opacity-50 sm:flex-none"
                    >

                      {downloading ? (

                        <LoaderCircle
                          size={17}
                          className="animate-spin"
                        />

                      ) : (

                        <Download size={17} />

                      )}

                      {downloading
                        ? "Generating PDF..."
                        : "Download PDF"}

                    </button>

                  ) : (

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setConfirmPublish(true)
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50 sm:flex-none"
                    >

                      <Send size={17} />

                      Publish Result

                    </button>

                  )}

                </div>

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
            if (!publishingRef.current) {
              setConfirmPublish(false);
            }
          }}
        >

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-title"
            onClick={(event) =>
              event.stopPropagation()
            }
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl"
          >

            <div className="flex items-center justify-between">

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">

                <Send size={21} />

              </div>

              <button
                type="button"
                disabled={publishing}
                aria-label="Close confirmation"
                onClick={() =>
                  setConfirmPublish(false)
                }
                className="rounded-lg p-2 text-muted hover:bg-background disabled:opacity-50"
              >

                <X size={19} />

              </button>

            </div>

            <h2
              id="publish-title"
              className="mt-4 text-lg font-bold text-heading"
            >
              Publish Debate Result?
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-muted">
              The result will be saved permanently
              and included in the overall leaderboard.
              Published results cannot currently be edited.
            </p>

            <div className="mt-4 rounded-xl border border-border bg-background p-3">

              <p className="text-sm font-semibold text-heading">

                {currentResult.topic}

              </p>

              <p className="mt-2 text-xs font-medium text-primary">

                {currentResult.winner === "draw"
                  ? "Result: Draw"
                  : `Winner: Team ${currentResult.winner}`}

              </p>

              <p className="mt-1 text-xs text-muted">

                {currentResult.totalPresent} evaluated students

              </p>

            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">

              <button
                autoFocus
                type="button"
                disabled={publishing}
                onClick={() =>
                  setConfirmPublish(false)
                }
                className="rounded-xl border border-border px-3 py-2.5 text-sm font-medium text-heading hover:bg-background disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50"
              >

                {publishing ? (

                  <LoaderCircle
                    size={16}
                    className="animate-spin"
                  />

                ) : (

                  <Send size={16} />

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
