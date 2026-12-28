import { useEffect, useState } from "react";

import {
  Star,
  History,
  ChartNoAxesCombined,
  Users,
  UserCheck,
  Clock,
  LoaderCircle,
  AlertCircle,
  ClipboardCheck,
  CircleCheck,
  RefreshCw,
} from "lucide-react";

import StatCard from "../../components/admin/StatCard";

import EvaluationForm from
  "../../components/admin/EvaluationForm";

import EvaluationHistory from
  "../../components/admin/EvaluationHistory";

import StudentPerformance from
  "../../components/admin/StudentPerformance";

import {
  getDebates,
} from "../../services/debateService";

import {
  getDebateEvaluations,
} from "../../services/evaluationService";

const tabs = [
  {
    id: "evaluate",
    label: "Evaluate Students",
    icon: Star,
  },
  {
    id: "history",
    label: "Evaluation History",
    icon: History,
  },
  {
    id: "performance",
    label: "Student Performance",
    icon: ChartNoAxesCombined,
  },
];

export default function Evaluation() {
  const [activeTab, setActiveTab] = useState("evaluate");

  const [debates, setDebates] = useState([]);
  const [debateId, setDebateId] = useState("");
  const [details, setDetails] = useState(null);
  const [studentId, setStudentId] = useState("");

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [error, setError] = useState("");
  const [detailsError, setDetailsError] = useState("");

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Fetch eligible debates
  const fetchDebates = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getDebates();

      const eligibleDebates = (
        response.debates || []
      ).filter(
        (debate) =>
          ["ongoing", "completed"].includes(
            debate.status
          ) && debate.teamsGenerated
      );

      setDebates(eligibleDebates);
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

  // Fetch debate evaluations
  useEffect(() => {
    let cancelled = false;

    setDetails(null);
    setStudentId("");
    setDirty(false);
    setDetailsError("");

    if (!debateId) {
      setDetailsLoading(false);
      return;
    }

    const fetchDetails = async () => {
      try {
        setDetailsLoading(true);

        const response = await getDebateEvaluations(
          debateId
        );

        if (cancelled) return;

        setDetails(response);

        const students =
          response.eligibleStudents || [];

        const nextStudent =
          students.find((item) => !item.evaluated) ||
          students[0];

        setStudentId(
          nextStudent?.student?._id || ""
        );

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

  // Unsaved changes warning
  useEffect(() => {
    if (!dirty) return;

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload
    );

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

  // Tab selection
  const handleTabChange = (tab) => {
    if (tab === activeTab) return;

    if (!confirmDiscard()) return;

    setDirty(false);
    setActiveTab(tab);

    if (tab === "evaluate") {
      fetchDebates();
      setReloadKey((prev) => prev + 1);
    }
  };

  // Debate selection
  const handleDebateChange = (event) => {
    if (!confirmDiscard()) return;

    setDirty(false);
    setDebateId(event.target.value);
  };

  // Student selection
  const handleStudentChange = (id) => {
    if (id === studentId) return;

    if (!confirmDiscard()) return;

    setDirty(false);
    setStudentId(id);
  };

  const eligibleStudents =
    details?.eligibleStudents || [];

  const evaluations =
    details?.evaluations || [];

  const selectedStudent = eligibleStudents.find(
    (item) => item.student._id === studentId
  );

  const existingEvaluation = evaluations.find(
    (item) => item.student?._id === studentId
  );

  const evaluatedCount = eligibleStudents.filter(
    (item) => item.evaluated
  ).length;

  const pendingCount =
    eligibleStudents.length - evaluatedCount;

  // Update local data after successful save
  const handleEvaluationSaved = (evaluation) => {
    setDetails((prev) => {
      if (!prev) return prev;

      const savedStudentId =
        evaluation.student._id;

      const updatedEvaluations = [
        ...prev.evaluations.filter(
          (item) =>
            item.student?._id !== savedStudentId
        ),
        evaluation,
      ];

      const updatedStudents =
        prev.eligibleStudents.map((item) =>
          item.student._id === savedStudentId
            ? { ...item, evaluated: true }
            : item
        );

      return {
        ...prev,
        evaluations: updatedEvaluations,
        eligibleStudents: updatedStudents,
      };
    });

    setDirty(false);
  };

  const canEvaluate =
    details?.attendanceMarked &&
    details?.debate?.teamsGenerated &&
    ["ongoing", "completed"].includes(
      details?.debate?.status
    );

  return (
    <div className="space-y-7">

      {/* Page Header */}
      <section>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Evaluation & Feedback
        </h1>

        <p className="mt-2 text-sm text-muted">
          Evaluate, review and improve student performance.
        </p>

      </section>

      {/* Navigation Tabs */}
      <section className="flex gap-2 overflow-x-auto rounded-2xl border border-border bg-white p-2">

        {tabs.map((tab) => {
          const Icon = tab.icon;

          return (

            <button
              key={tab.id}
              disabled={saving}
              onClick={() =>
                handleTabChange(tab.id)
              }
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

      {/* Evaluation History */}
      {activeTab === "history" && (
        <EvaluationHistory />
      )}

      {/* Student Performance */}
      {activeTab === "performance" && (
        <StudentPerformance />
      )}

      {/* Evaluate Students */}
      {activeTab === "evaluate" && (

        <>

          {/* Debate Selection */}
          <section className="rounded-2xl border border-border bg-white p-5 shadow-sm">

            <label
              htmlFor="evaluation-debate"
              className="mb-3 block text-sm font-semibold"
            >
              Select Debate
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
                  className="mt-3 text-sm text-primary"
                >
                  Try Again
                </button>

              </div>

            ) : (

              <div className="flex gap-3">

                <select
                  id="evaluation-debate"
                  value={debateId}
                  disabled={saving}
                  onChange={handleDebateChange}
                  className="min-w-0 flex-1 rounded-xl border border-border bg-white px-4 py-3.5 text-sm outline-none focus:border-primary"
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
                  disabled={saving || detailsLoading}
                  aria-label="Refresh debate evaluations"
                  onClick={() => {
                    if (!confirmDiscard()) return;

                    fetchDebates();

                    setReloadKey((prev) => prev + 1);
                  }}
                  className="rounded-xl border border-border p-3 text-muted hover:bg-background"
                >

                  <RefreshCw size={18} />

                </button>

              </div>

            )}

            {!loading && !error && debates.length === 0 && (

              <p className="mt-3 text-sm text-muted">
                Generate teams and start a debate first.
              </p>

            )}

          </section>

          {/* Empty State */}
          {!debateId && !loading && (

            <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-border bg-white p-6 text-center">

              <div className="mb-4 rounded-2xl bg-[#f8eee7] p-5 text-primary">

                <Star size={38} />

              </div>

              <h2 className="text-lg font-semibold">
                Ready to Evaluate?
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                Select a debate to evaluate present students
                and provide personalized feedback.
              </p>

            </div>

          )}

          {/* Loading */}
          {detailsLoading && (

            <div className="flex min-h-64 items-center justify-center rounded-2xl border border-border bg-white">

              <LoaderCircle
                size={32}
                className="animate-spin text-primary"
              />

            </div>

          )}

          {/* Error */}
          {detailsError && (

            <div className="rounded-xl border border-red-100 bg-red-50 p-4">

              <p className="text-sm text-danger">
                {detailsError}
              </p>

              <button
                onClick={() =>
                  setReloadKey((prev) => prev + 1)
                }
                className="mt-3 text-sm font-medium text-primary"
              >
                Try Again
              </button>

            </div>

          )}

          {/* Attendance Required */}
          {details && !details.attendanceMarked && (

            <div className="flex items-start gap-3 rounded-2xl border border-orange-100 bg-orange-50 p-5">

              <ClipboardCheck
                size={24}
                className="shrink-0 text-orange-700"
              />

              <div>

                <h3 className="font-semibold text-orange-700">
                  Attendance Required
                </h3>

                <p className="mt-2 text-sm text-orange-700">
                  Please mark and save attendance before
                  evaluating students.
                </p>

              </div>

            </div>

          )}

          {details && details.attendanceMarked && !canEvaluate && (

            <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-danger">
              This debate is not eligible for evaluation.
            </div>

          )}

          {canEvaluate && (

            <>

              {/* Statistics */}
              <section className="grid gap-3 sm:grid-cols-3">

                <StatCard
                  title="Eligible Students"
                  value={eligibleStudents.length}
                  icon={Users}
                  description="Present students"
                />

                <StatCard
                  title="Evaluated"
                  value={evaluatedCount}
                  icon={UserCheck}
                  description="Completed evaluations"
                />

                <StatCard
                  title="Pending"
                  value={pendingCount}
                  icon={Clock}
                  description="Awaiting evaluation"
                />

              </section>

              {eligibleStudents.length === 0 ? (

                <div className="rounded-2xl border border-border bg-white p-8 text-center">

                  <AlertCircle
                    size={32}
                    className="mx-auto mb-3 text-muted"
                  />

                  <h3 className="font-semibold">
                    No Eligible Students
                  </h3>

                  <p className="mt-2 text-sm text-muted">
                    Only present students can be evaluated.
                  </p>

                </div>

              ) : (

                <section className="grid items-start gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">

                  {/* Student List */}
                  <aside className="rounded-2xl border border-border bg-white p-4 xl:sticky xl:top-24">

                    <h2 className="font-semibold">
                      Select Student
                    </h2>

                    <p className="mt-1 text-xs text-muted">
                      {evaluatedCount} of{" "}
                      {eligibleStudents.length} evaluated
                    </p>

                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-background">

                      <div
                        className="h-full rounded-full bg-success transition-all"
                        style={{
                          width: `${
                            evaluatedCount /
                            eligibleStudents.length *
                            100
                          }%`,
                        }}
                      />

                    </div>

                    <div className="mt-5 max-h-[550px] space-y-2 overflow-y-auto">

                      {eligibleStudents.map((item) => {

                        const student = item.student;

                        const evaluation = evaluations.find(
                          (record) =>
                            record.student?._id === student._id
                        );

                        return (

                          <button
                            key={student._id}
                            disabled={saving}
                            onClick={() =>
                              handleStudentChange(
                                student._id
                              )
                            }
                            className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                              studentId === student._id
                                ? "border-primary bg-[#f8eee7]"
                                : "border-border hover:bg-background"
                            }`}
                          >

                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f8eee7] text-sm font-bold text-primary">

                              {student.name.charAt(0)}

                            </div>

                            <div className="min-w-0 flex-1">

                              <p className="truncate text-sm font-semibold">
                                {student.name}
                              </p>

                              <p className="mt-1 text-xs text-muted">
                                Team {item.team}
                              </p>

                            </div>

                            {item.evaluated ? (

                              <div className="shrink-0 text-right">

                                <p className="text-sm font-bold text-success">
                                  {evaluation?.totalScore}/100
                                </p>

                                <CircleCheck
                                  size={14}
                                  className="ml-auto mt-1 text-success"
                                />

                              </div>

                            ) : (

                              <span className="text-xs text-muted">
                                Pending
                              </span>

                            )}

                          </button>

                        );
                      })}

                    </div>

                  </aside>

                  {/* Evaluation Form */}
                  <div className="min-w-0">

                    {dirty && (

                      <div className="mb-4 rounded-xl border border-orange-100 bg-orange-50 p-3 text-sm text-orange-700">
                        You have unsaved evaluation changes.
                      </div>

                    )}

                    {selectedStudent && (

                      <EvaluationForm
                        key={`${debateId}-${studentId}`}
                        debateId={debateId}
                        student={selectedStudent.student}
                        team={selectedStudent.team}
                        evaluation={existingEvaluation}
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