
import { useEffect, useState } from "react";

import {
  Star,
  History,
  ChartNoAxesCombined,
  LoaderCircle,
  AlertCircle,
  ClipboardCheck,
  CircleCheck,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import EvaluationForm from "../../components/admin/EvaluationForm";
import EvaluationHistory from "../../components/admin/EvaluationHistory";
import StudentPerformance from "../../components/admin/StudentPerformance";

import { getDebates } from "../../services/debateService";
import { getDebateEvaluations } from "../../services/evaluationService";

const tabs = [
  { id: "evaluate", label: "Evaluate Students", icon: Star },
  { id: "history", label: "Evaluation History", icon: History },
  { id: "performance", label: "Student Performance", icon: ChartNoAxesCombined },
];

export default function Evaluation() {
  const [activeTab, setActiveTab] = useState("evaluate");

  const [debates, setDebates] = useState([]);
  const [debateId, setDebateId] = useState("");
  const [details, setDetails] = useState(null);
  const [studentId, setStudentId] = useState("");
  const [studentSearch, setStudentSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [error, setError] = useState("");
  const [detailsError, setDetailsError] = useState("");

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // ==========================================
  // FETCH DEBATES
  // ==========================================

  const fetchDebates = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getDebates();

      setDebates(
        (response.debates || []).filter(
          (debate) =>
            ["ongoing", "completed"].includes(debate.status) &&
            debate.teamsGenerated
        )
      );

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

  // ==========================================
  // FETCH EVALUATIONS
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    setDetails(null);
    setStudentId("");
    setStudentSearch("");
    setDirty(false);
    setDetailsError("");

    if (!debateId) {
      setDetailsLoading(false);
      return;
    }

    const fetchDetails = async () => {
      try {
        setDetailsLoading(true);

        const response = await getDebateEvaluations(debateId);

        if (cancelled) return;

        setDetails(response);

        const students = response.eligibleStudents || [];

        const nextStudent =
          students.find((item) => !item.evaluated) ||
          students[0];

        setStudentId(nextStudent?.student?._id || "");

      } catch (error) {
        if (!cancelled) {
          setDetailsError(
            error.response?.data?.message ||
              "Unable to load debate evaluations"
          );
        }

      } finally {
        if (!cancelled) {
          setDetailsLoading(false);
        }
      }
    };

    fetchDetails();

    return () => {
      cancelled = true;
    };

  }, [debateId, reloadKey]);

  // ==========================================
  // UNSAVED CHANGES
  // ==========================================

  useEffect(() => {
    if (!dirty) return;

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () =>
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload
      );

  }, [dirty]);

  const confirmDiscard = () => {
    if (saving) return false;
    if (!dirty) return true;

    return window.confirm(
      "You have unsaved evaluation changes. Discard them?"
    );
  };

  const handleTabChange = (tab) => {
    if (tab === activeTab || !confirmDiscard()) return;

    setDirty(false);
    setActiveTab(tab);

    if (tab === "evaluate") {
      fetchDebates();
      setReloadKey((previous) => previous + 1);
    }
  };

  const handleDebateChange = (event) => {
    if (!confirmDiscard()) return;

    setDirty(false);
    setDebateId(event.target.value);
  };

  const handleStudentChange = (id) => {
    if (id === studentId || !confirmDiscard()) return;

    setDirty(false);
    setStudentId(id);
  };

  // ==========================================
  // COMPUTED DATA
  // ==========================================

  const eligibleStudents = details?.eligibleStudents || [];
  const evaluations = details?.evaluations || [];

  const selectedIndex = eligibleStudents.findIndex(
    (item) => item.student?._id === studentId
  );

  const selectedStudent = eligibleStudents[selectedIndex];

  const existingEvaluation = evaluations.find(
    (item) => item.student?._id === studentId
  );

  const evaluatedCount = eligibleStudents.filter(
    (item) => item.evaluated
  ).length;

  const pendingCount =
    eligibleStudents.length - evaluatedCount;

  const progress = eligibleStudents.length
    ? (evaluatedCount / eligibleStudents.length) * 100
    : 0;

  const hasNextPending = eligibleStudents.some(
    (item) =>
      !item.evaluated &&
      item.student._id !== studentId
  );

  const filteredStudents = eligibleStudents.filter(
    (item) =>
      [item.student?.name, item.student?.studentId]
        .some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(studentSearch.trim().toLowerCase())
        )
  );

  const canEvaluate =
    details?.attendanceMarked &&
    details?.debate?.teamsGenerated &&
    ["ongoing", "completed"].includes(
      details?.debate?.status
    );

  // ==========================================
  // PREVIOUS / NEXT STUDENT
  // ==========================================

  const navigateStudent = (direction) => {
    const nextIndex = selectedIndex + direction;

    if (
      nextIndex < 0 ||
      nextIndex >= eligibleStudents.length
    ) {
      return;
    }

    handleStudentChange(
      eligibleStudents[nextIndex].student._id
    );
  };

  // ==========================================
  // SAVE & NEXT STUDENT
  // ==========================================

  const handleEvaluationSaved = (evaluation) => {
    const savedStudentId = evaluation.student._id;

    setDetails((previous) => {
      if (!previous) return previous;

      return {
        ...previous,

        evaluations: [
          ...previous.evaluations.filter(
            (item) =>
              item.student?._id !== savedStudentId
          ),
          evaluation,
        ],

        eligibleStudents:
          previous.eligibleStudents.map((item) =>
            item.student._id === savedStudentId
              ? { ...item, evaluated: true }
              : item
          ),
      };
    });

    setDirty(false);

    const savedIndex = eligibleStudents.findIndex(
      (item) => item.student._id === savedStudentId
    );

    const remainingStudents = [
      ...eligibleStudents.slice(savedIndex + 1),
      ...eligibleStudents.slice(0, savedIndex),
    ];

    const nextPending = remainingStudents.find(
      (item) =>
        !item.evaluated &&
        item.student._id !== savedStudentId
    );

    if (nextPending) {
      setStudentSearch("");
      setStudentId(nextPending.student._id);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-4">

      {/* PAGE HEADER */}

      <section>
        <h1 className="text-2xl font-bold text-heading sm:text-3xl">
          Evaluation & Feedback
        </h1>

        <p className="mt-1 text-sm text-muted">
          Evaluate students and track performance.
        </p>
      </section>

      {/* TABS */}

      <section className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1.5">

        {tabs.map(({ id, label, icon: Icon }) => (

          <button
            key={id}
            type="button"
            disabled={saving}
            aria-pressed={activeTab === id}
            onClick={() => handleTabChange(id)}
            className={`flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition sm:flex-1 ${
              activeTab === id
                ? "bg-primary-soft text-primary"
                : "text-muted hover:bg-background hover:text-heading"
            }`}
          >
            <Icon size={18} />
            {label}
          </button>

        ))}

      </section>

      {activeTab === "history" && (
        <EvaluationHistory />
      )}

      {activeTab === "performance" && (
        <StudentPerformance />
      )}

      {activeTab === "evaluate" && (

        <>

          {/* COMPACT DEBATE SELECTOR */}

          <section className="rounded-xl border border-border bg-surface p-4">

            {loading ? (

              <div className="flex items-center gap-2 text-sm text-muted">
                <LoaderCircle
                  size={18}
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
                  type="button"
                  onClick={fetchDebates}
                  className="mt-2 text-sm font-medium text-primary"
                >
                  Try Again
                </button>
              </div>

            ) : (

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">

                <label
                  htmlFor="evaluation-debate"
                  className="shrink-0 text-sm font-semibold text-heading"
                >
                  Select Debate
                </label>

                <div className="flex min-w-0 flex-1 gap-2">

                  <select
                    id="evaluation-debate"
                    value={debateId}
                    disabled={saving}
                    onChange={handleDebateChange}
                    className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-heading outline-none focus:border-primary"
                  >
                    <option value="">
                      Choose a debate
                    </option>

                    {debates.map((debate) => (

                      <option
                        key={debate._id}
                        value={debate._id}
                      >
                        {debate.topic} — {debate.date}
                        {" "}({debate.status})
                      </option>

                    ))}

                  </select>

                  <button
                    type="button"
                    aria-label="Refresh evaluations"
                    disabled={saving || detailsLoading}
                    onClick={() => {
                      if (!confirmDiscard()) return;

                      fetchDebates();

                      setReloadKey(
                        (previous) => previous + 1
                      );
                    }}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-muted transition hover:bg-background hover:text-primary disabled:opacity-50"
                  >
                    <RefreshCw size={17} />
                  </button>

                </div>

              </div>

            )}

            {!loading && !error && !debates.length && (

              <p className="mt-3 text-sm text-muted">
                Generate teams and start a debate first.
              </p>

            )}

          </section>

          {/* EMPTY STATE */}

          {!debateId && !loading && !error && (

            <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-border bg-surface p-6 text-center">

              <div className="mb-3 rounded-xl bg-primary-soft p-3 text-primary">
                <Star size={28} />
              </div>

              <h2 className="font-semibold text-heading">
                Select a Debate
              </h2>

              <p className="mt-2 text-sm text-muted">
                Choose a debate to begin evaluation.
              </p>

            </div>

          )}

          {detailsLoading && (

            <div className="flex min-h-48 items-center justify-center rounded-xl border border-border bg-surface">
              <LoaderCircle
                size={30}
                className="animate-spin text-primary"
              />
            </div>

          )}

          {detailsError && (

            <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 p-4">

              <p className="text-sm text-heading">
                {detailsError}
              </p>

              <button
                type="button"
                onClick={() =>
                  setReloadKey((previous) => previous + 1)
                }
                className="mt-2 text-sm font-medium text-primary"
              >
                Try Again
              </button>

            </div>

          )}

          {details && !details.attendanceMarked && (

            <div className="flex gap-3 rounded-xl border border-primary/30 bg-primary-soft p-4">

              <ClipboardCheck
                size={22}
                className="shrink-0 text-primary"
              />

              <div>
                <h3 className="font-semibold text-heading">
                  Attendance Required
                </h3>

                <p className="mt-1 text-sm text-muted">
                  Mark attendance before evaluating students.
                </p>
              </div>

            </div>

          )}

          {details && details.attendanceMarked && !canEvaluate && (

            <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-heading">
              This debate is not eligible for evaluation.
            </div>

          )}

          {canEvaluate && (

            <>

              {eligibleStudents.length === 0 ? (

                <div className="rounded-xl border border-border bg-surface p-8 text-center">

                  <AlertCircle
                    size={28}
                    className="mx-auto mb-3 text-muted"
                  />

                  <h3 className="font-semibold text-heading">
                    No Eligible Students
                  </h3>

                  <p className="mt-2 text-sm text-muted">
                    Only present students can be evaluated.
                  </p>

                </div>

              ) : (

                <section className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)]">

                  {/* ==========================================
                      LEFT — STUDENT LIST
                  ========================================== */}

                  <aside className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface lg:sticky lg:top-20">

                    <div className="space-y-3 border-b border-border p-4">

                      <div className="flex items-center justify-between gap-2">

                        <h2 className="font-semibold text-heading">
                          Students
                        </h2>

                        <span className="text-xs font-medium text-muted">
                          {evaluatedCount}/{eligibleStudents.length}
                        </span>

                      </div>

                      <div
                        role="progressbar"
                        aria-label="Evaluation progress"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(progress)}
                        className="h-1.5 overflow-hidden rounded-full bg-background"
                      >

                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${progress}%` }}
                        />

                      </div>

                      <div className="flex justify-between gap-2 text-xs">

                        <span className="text-success">
                          {evaluatedCount} evaluated
                        </span>

                        <span className="text-muted">
                          {pendingCount} pending
                        </span>

                      </div>

                      {/* Desktop search */}

                      <div className="hidden items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 lg:flex">

                        <Search
                          size={16}
                          className="shrink-0 text-muted"
                        />

                        <input
                          aria-label="Search students"
                          value={studentSearch}
                          onChange={(event) =>
                            setStudentSearch(event.target.value)
                          }
                          placeholder="Search students..."
                          className="min-w-0 flex-1 bg-transparent text-xs text-heading outline-none placeholder:text-muted"
                        />

                      </div>

                    </div>

                    {/* Desktop student list */}

                    <div className="hidden max-h-[58dvh] space-y-2 overflow-y-auto p-2 lg:block">

                      {filteredStudents.map((item) => {
                        const student = item.student;

                        const record = evaluations.find(
                          (entry) =>
                            entry.student?._id === student._id
                        );

                        const selected =
                          studentId === student._id;

                        return (

                          <button
                            key={student._id}
                            type="button"
                            disabled={saving}
                            aria-pressed={selected}
                            onClick={() =>
                              handleStudentChange(student._id)
                            }
                            className={`flex w-full items-center gap-2.5 rounded-lg border p-2.5 text-left transition ${
                              selected
                                ? "border-primary bg-primary-soft"
                                : "border-transparent hover:bg-background"
                            }`}
                          >

                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">

                              {student.name.charAt(0).toUpperCase()}

                            </div>

                            <div className="min-w-0 flex-1">

                              <p className="truncate text-sm font-semibold text-heading">
                                {student.name}
                              </p>

                              <p className="mt-0.5 text-xs text-muted">
                                Team {item.team}
                              </p>

                            </div>

                            {item.evaluated ? (

                              <div className="flex shrink-0 flex-col items-end gap-1">

                                <span className="text-xs font-semibold text-heading">
                                  {record?.totalScore ?? "—"}/100
                                </span>

                                <CircleCheck
                                  size={15}
                                  className="text-success"
                                />

                              </div>

                            ) : (

                              <span className="h-2 w-2 shrink-0 rounded-full bg-muted" />

                            )}

                          </button>

                        );
                      })}

                      {!filteredStudents.length && (
                        <p className="p-4 text-center text-xs text-muted">
                          No students found.
                        </p>
                      )}

                    </div>

                    {/* Mobile student selector */}

                    <div className="p-3 lg:hidden">

                      <div className="flex items-center gap-2">

                        <button
                          type="button"
                          aria-label="Previous student"
                          disabled={saving || selectedIndex <= 0}
                          onClick={() => navigateStudent(-1)}
                          className="rounded-lg border border-border p-2.5 text-heading disabled:opacity-30"
                        >
                          <ChevronLeft size={18} />
                        </button>

                        <select
                          aria-label="Select student"
                          disabled={saving}
                          value={studentId}
                          onChange={(event) =>
                            handleStudentChange(event.target.value)
                          }
                          className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2 py-2.5 text-sm text-heading outline-none"
                        >

                          {eligibleStudents.map((item) => (

                            <option
                              key={item.student._id}
                              value={item.student._id}
                            >
                              {item.student.name}
                              {item.evaluated
                                ? " — Evaluated"
                                : " — Pending"}
                            </option>

                          ))}

                        </select>

                        <button
                          type="button"
                          aria-label="Next student"
                          disabled={
                            saving ||
                            selectedIndex >=
                              eligibleStudents.length - 1
                          }
                          onClick={() => navigateStudent(1)}
                          className="rounded-lg border border-border p-2.5 text-heading disabled:opacity-30"
                        >
                          <ChevronRight size={18} />
                        </button>

                      </div>

                    </div>

                  </aside>

                  {/* ==========================================
                      RIGHT — MARKSHEET
                  ========================================== */}

                  <div className="min-w-0 space-y-3">

                    {dirty && (

                      <p className="rounded-lg border border-primary/30 bg-primary-soft px-3 py-2 text-xs font-medium text-heading">
                        Unsaved evaluation changes
                      </p>

                    )}

                    {selectedStudent && (

                      <EvaluationForm
                        key={`${debateId}-${studentId}`}
                        debateId={debateId}
                        student={selectedStudent.student}
                        team={selectedStudent.team}
                        evaluation={existingEvaluation}
                        hasNextPending={hasNextPending}
                        onSuccess={handleEvaluationSaved}
                        onDirtyChange={setDirty}
                        onSavingChange={setSaving}
                      />

                    )}

                  </div>

                </section>

              )}

            </>

          )}

        </>

      )}

    </div>
  );
}
