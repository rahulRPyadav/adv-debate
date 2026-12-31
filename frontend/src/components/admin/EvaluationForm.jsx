
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Save,
  LoaderCircle,
  CircleCheck,
  MessageSquareText,
  ArrowRight,
  ChevronDown,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  evaluationCriteria,
  createEmptyScores,
  calculateTotal,
  calculateGrade,
} from "../../utils/evaluationUtils";

import { saveEvaluation } from "../../services/evaluationService";

// ==========================================
// VALIDATE SCORE
// ==========================================

const isValidScore = (value) =>
  value !== "" &&
  value != null &&
  Number.isInteger(Number(value)) &&
  Number(value) >= 0 &&
  Number(value) <= 20;

export default function EvaluationForm({
  debateId,
  student,
  team,
  evaluation,
  hasNextPending = false,
  onSuccess,
  onDirtyChange,
  onSavingChange,
}) {
  const [scores, setScores] = useState(
    evaluation?.scores || createEmptyScores()
  );

  const [strengths, setStrengths] = useState(
    evaluation?.strengths || ""
  );

  const [improvements, setImprovements] = useState(
    evaluation?.improvements || ""
  );

  const [feedback, setFeedback] = useState(
    evaluation?.feedback || ""
  );

  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [feedbackOpen, setFeedbackOpen] = useState(
    Boolean(
      evaluation?.feedback ||
      evaluation?.strengths ||
      evaluation?.improvements
    )
  );

  const savingRef = useRef(false);
  const scoreInputRefs = useRef([]);
  const saveButtonRef = useRef(null);
  const feedbackButtonRef = useRef(null);

  // ==========================================
  // RESET STUDENT FORM
  // ==========================================

  useEffect(() => {

    setScores(
      evaluation?.scores || createEmptyScores()
    );

    setStrengths(evaluation?.strengths || "");
    setImprovements(evaluation?.improvements || "");
    setFeedback(evaluation?.feedback || "");

    setFeedbackOpen(
      Boolean(
        evaluation?.feedback ||
        evaluation?.strengths ||
        evaluation?.improvements
      )
    );

    setDirty(false);

  }, [student._id, evaluation]);

  // Automatically focus first marks field on desktop

  useEffect(() => {

    if (window.matchMedia("(pointer: fine)").matches) {

      scoreInputRefs.current[0]?.focus({
        preventScroll: true,
      });

    }

  }, [student._id]);

  // ==========================================
  // SCORE CALCULATIONS
  // ==========================================

  const totalScore = calculateTotal(scores);

  const markedCount = evaluationCriteria.filter(
    ({ key }) => isValidScore(scores[key])
  ).length;

  const allMarked =
    markedCount === evaluationCriteria.length;

  const gradeData = calculateGrade(totalScore);

  const alreadySaved = Boolean(evaluation && !dirty);

  const markDirty = () => {
    setDirty(true);
    onDirtyChange?.(true);
  };

  // ==========================================
  // ENTER MARKS
  // ==========================================

  const handleScoreChange = (key, value) => {
    if (value === "") {

      setScores((previous) => ({
        ...previous,
        [key]: "",
      }));

      markDirty();
      return;

    }

    const score = Number(value);

    if (!isValidScore(score)) return;

    setScores((previous) => ({
      ...previous,
      [key]: score,
    }));

    markDirty();
  };

  // ==========================================
  // ENTER KEY — NEXT MARKS FIELD
  // ==========================================

  const handleScoreKeyDown = (event, index) => {
    if (
      event.key !== "Enter" ||
      event.nativeEvent?.isComposing
    ) {
      return;
    }

    // Prevent accidental form submission

    event.preventDefault();

    if (saving || event.repeat) return;

    const currentCriterion =
      evaluationCriteria[index];

    if (!isValidScore(scores[currentCriterion.key])) {
      event.currentTarget.reportValidity();
      return;
    }

    // Focus next criterion

    if (index < evaluationCriteria.length - 1) {

      scoreInputRefs.current[index + 1]?.focus();

      return;

    }

    // Focus the first incomplete criterion, if any

    const missingIndex = evaluationCriteria.findIndex(
      ({ key }) => !isValidScore(scores[key])
    );

    if (missingIndex !== -1) {

      scoreInputRefs.current[missingIndex]?.focus();

      return;

    }

    // Last Enter focuses Save instead of submitting

    if (
      saveButtonRef.current &&
      !saveButtonRef.current.disabled
    ) {

      saveButtonRef.current.focus();

    } else {

      feedbackButtonRef.current?.focus();

    }
  };

  // ==========================================
  // SAVE EVALUATION
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving || savingRef.current || alreadySaved) {
      return;
    }

    if (!allMarked) {
      toast.error("Please enter all five scores");
      return;
    }

    savingRef.current = true;

    try {
      setSaving(true);
      onSavingChange?.(true);

      const finalScores = {};

      evaluationCriteria.forEach(({ key }) => {
        finalScores[key] = Number(scores[key]);
      });

      const response = await saveEvaluation(
        debateId,
        student._id,
        {
          scores: finalScores,
          strengths,
          improvements,
          feedback,
        }
      );

      setDirty(false);
      onDirtyChange?.(false);

      toast.success(response.message);

      onSuccess?.(response.evaluation);

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
          "Unable to save evaluation"
      );

    } finally {

      savingRef.current = false;

      setSaving(false);
      onSavingChange?.(false);

    }
  };

  const buttonLabel = saving
    ? "Saving..."
    : alreadySaved
      ? "Evaluation Saved"
      : hasNextPending
        ? evaluation
          ? "Update & Next Student"
          : "Save & Next Student"
        : evaluation
          ? "Update Evaluation"
          : "Save Evaluation";

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={`Evaluate ${student.name}`}
      className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface"
    >

      {/* ==========================================
          COMPACT STUDENT HEADER
      ========================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">

        <div className="min-w-0">

          <h2 className="truncate font-semibold text-heading">
            {student.name}
          </h2>

          <p className="mt-1 text-xs text-muted">
            Team {team}
            {student.studentId
              ? ` · ${student.studentId}`
              : ""}
          </p>

        </div>

        <div className="rounded-lg bg-background px-3 py-1.5 text-xs font-medium text-muted">

          {markedCount}/{evaluationCriteria.length} marked

        </div>

      </div>

      {/* ==========================================
          MARKSHEET HEADER
      ========================================== */}

      <div className="flex items-center justify-between gap-3 border-b border-border bg-background px-4 py-2.5">

        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
          Evaluation Criteria
        </span>

        <span className="text-xs font-medium text-muted">
          Marks / 20
        </span>

      </div>

      {/* ==========================================
          DIRECT MARKS INPUTS
      ========================================== */}

      <div className="divide-y divide-border px-4">

        {evaluationCriteria.map((item, index) => (

          <div
            key={item.key}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
          >

            <div className="min-w-0">

              <label
                htmlFor={`score-${item.key}`}
                className="block text-sm font-semibold text-heading"
              >

                {item.label}

              </label>

              <p className="mt-1 text-xs leading-relaxed text-muted">

                {item.description}

              </p>

            </div>

            <div className="flex shrink-0 items-center gap-2">

              <input
                ref={(element) => {
                  scoreInputRefs.current[index] = element;
                }}
                id={`score-${item.key}`}
                type="number"
                inputMode="numeric"
                min="0"
                max="20"
                step="1"
                required
                disabled={saving}
                placeholder="—"
                value={scores[item.key] ?? ""}
                onChange={(event) =>
                  handleScoreChange(
                    item.key,
                    event.target.value
                  )
                }
                onKeyDown={(event) =>
                  handleScoreKeyDown(event, index)
                }
                className="h-10 w-18 rounded-lg border border-border bg-background px-2 text-center text-base font-semibold tabular-nums text-heading outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 sm:w-22"
              />

              <span className="text-xs font-medium text-muted">
                /20
              </span>

            </div>

          </div>

        ))}

      </div>

      {/* KEYBOARD INSTRUCTION */}

      <div className="hidden items-center gap-2 border-t border-border px-4 py-2.5 text-xs text-muted sm:flex">

        Press

        <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-medium text-heading">
          Enter
        </kbd>

        to move to the next criterion.

      </div>

      {/* ==========================================
          OPTIONAL FEEDBACK
      ========================================== */}

      <div className="border-t border-border">

        <button
          ref={feedbackButtonRef}
          type="button"
          aria-expanded={feedbackOpen}
          aria-controls="evaluation-feedback-panel"
          onClick={() =>
            setFeedbackOpen((previous) => !previous)
          }
          className="flex w-full items-center gap-2.5 px-4 py-3 text-left transition hover:bg-background"
        >

          <MessageSquareText
            size={18}
            className="shrink-0 text-primary"
          />

          <span className="flex-1 text-sm font-medium text-heading">

            Personal Feedback

            <span className="ml-1.5 text-xs font-normal text-muted">
              (Optional)
            </span>

          </span>

          <ChevronDown
            size={17}
            className={`text-muted transition-transform ${
              feedbackOpen ? "rotate-180" : ""
            }`}
          />

        </button>

        <div
          id="evaluation-feedback-panel"
          hidden={!feedbackOpen}
          className="space-y-3 border-t border-border p-4"
        >

          <div>

            <label
              htmlFor="overall-feedback"
              className="mb-2 block text-sm font-medium text-heading"
            >
              Overall Feedback
            </label>

            <textarea
              id="overall-feedback"
              rows={2}
              value={feedback}
              disabled={saving}
              maxLength={3000}
              placeholder="Enter overall feedback..."
              onChange={(event) => {
                setFeedback(event.target.value);
                markDirty();
              }}
              className="w-full resize-y rounded-lg border border-border bg-background p-3 text-sm text-heading outline-none placeholder:text-muted focus:border-primary"
            />

          </div>

          <div className="grid gap-3 sm:grid-cols-2">

            {[
              {
                id: "strengths",
                label: "Strengths",
                value: strengths,
                setter: setStrengths,
                placeholder: "What did the student do well?",
              },
              {
                id: "improvements",
                label: "Areas for Improvement",
                value: improvements,
                setter: setImprovements,
                placeholder: "What should the student improve?",
              },
            ].map((item) => (

              <div key={item.id}>

                <label
                  htmlFor={item.id}
                  className="mb-2 block text-sm font-medium text-heading"
                >

                  {item.label}

                </label>

                <textarea
                  id={item.id}
                  rows={2}
                  value={item.value}
                  disabled={saving}
                  maxLength={2000}
                  placeholder={item.placeholder}
                  onChange={(event) => {
                    item.setter(event.target.value);
                    markDirty();
                  }}
                  className="w-full resize-y rounded-lg border border-border bg-background p-3 text-sm text-heading outline-none placeholder:text-muted focus:border-primary"
                />

              </div>

            ))}

          </div>

        </div>

      </div>

      {/* ==========================================
          TOTAL SCORE & SAVE
      ========================================== */}

      <div className="flex flex-col gap-3 border-t border-border bg-primary-soft p-4 sm:flex-row sm:items-center sm:justify-between">

        <div className="flex items-center gap-4">

          <div>

            <p className="text-xs font-medium text-muted">
              Total Score
            </p>

            <p
              aria-live="polite"
              className="mt-0.5 text-2xl font-bold tabular-nums text-primary"
            >

              {totalScore}

              <span className="ml-1 text-sm font-medium text-muted">
                /100
              </span>

            </p>

          </div>

          {allMarked && (

            <div className="border-l border-border pl-4">

              <p className="text-xs text-muted">
                Grade
              </p>

              <p className="mt-0.5 font-bold text-heading">
                {gradeData.grade}
              </p>

              <p className="text-xs text-muted">
                {gradeData.performance}
              </p>

            </div>

          )}

        </div>

        <button
          ref={saveButtonRef}
          type="submit"
          disabled={
            saving ||
            !allMarked ||
            alreadySaved
          }
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-50 sm:w-auto"
        >

          {saving ? (

            <LoaderCircle
              size={18}
              className="animate-spin"
            />

          ) : alreadySaved ? (

            <CircleCheck size={18} />

          ) : (

            <Save size={18} />

          )}

          {buttonLabel}

          {!saving &&
            !alreadySaved &&
            hasNextPending && (

              <ArrowRight size={17} />

            )}

        </button>

      </div>

    </form>
  );
}
