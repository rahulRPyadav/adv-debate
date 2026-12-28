import { useEffect, useState } from "react";

import {
  Save,
  LoaderCircle,
  CircleCheck,
  MessageSquareText,
  Star,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  evaluationCriteria,
  createEmptyScores,
  calculateTotal,
  calculateGrade,
} from "../../utils/evaluationUtils";

import {
  saveEvaluation,
} from "../../services/evaluationService";

export default function EvaluationForm({
  debateId,
  student,
  team,
  evaluation,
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

  useEffect(() => {
    setScores(
      evaluation?.scores || createEmptyScores()
    );

    setStrengths(evaluation?.strengths || "");
    setImprovements(evaluation?.improvements || "");
    setFeedback(evaluation?.feedback || "");
    setDirty(false);
  }, [student._id, evaluation]);

  const markDirty = () => {
    setDirty(true);
    onDirtyChange?.(true);
  };

  const totalScore = calculateTotal(scores);

  const allMarked = evaluationCriteria.every(
    ({ key }) =>
      scores[key] !== "" &&
      Number.isInteger(Number(scores[key])) &&
      Number(scores[key]) >= 0 &&
      Number(scores[key]) <= 20
  );

  const gradeData = calculateGrade(totalScore);

  const handleScoreChange = (key, value) => {
    if (value === "") {
      setScores((prev) => ({
        ...prev,
        [key]: "",
      }));

      markDirty();
      return;
    }

    const score = Number(value);

    if (
      !Number.isInteger(score) ||
      score < 0 ||
      score > 20
    ) {
      return;
    }

    setScores((prev) => ({
      ...prev,
      [key]: score,
    }));

    markDirty();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (!allMarked) {
      toast.error("Please enter all five scores");
      return;
    }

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
      setSaving(false);
      onSavingChange?.(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >

      {/* Student Information */}
      <section className="rounded-2xl border border-border bg-white p-5 shadow-sm">

        <div className="flex flex-wrap items-center gap-4">

          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#f8eee7] text-xl font-bold text-primary">
            {student.name.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">

            <h2 className="font-semibold">
              {student.name}
            </h2>

            <p className="mt-1 text-xs text-muted">
              {student.studentId} · Team {team}
            </p>

            <span className="mt-2 inline-block rounded-md bg-green-50 px-2 py-1 text-xs font-medium text-success">
              Present
            </span>

          </div>

          <div className="text-right">

            <p className="text-3xl font-bold text-primary">
              {totalScore}
              <span className="text-sm text-muted">
                /100
              </span>
            </p>

            <p className="mt-1 text-xs text-muted">
              Total Score
            </p>

          </div>

        </div>

      </section>

      {/* Evaluation Criteria */}
      <section className="rounded-2xl border border-border bg-white p-5 shadow-sm">

        <div className="mb-6 flex items-center gap-2">

          <Star
            size={20}
            className="text-primary"
          />

          <h2 className="font-semibold">
            Evaluation Criteria
          </h2>

        </div>

        <div className="space-y-7">

          {evaluationCriteria.map((item) => (

            <div key={item.key}>

              <div className="flex items-center justify-between gap-3">

                <div>

                  <label
                    htmlFor={`score-${item.key}`}
                    className="text-sm font-semibold"
                  >
                    {item.label}
                  </label>

                  <p className="mt-1 text-xs text-muted">
                    {item.description}
                  </p>

                </div>

                <div className="flex shrink-0 items-center gap-1">

                  <input
                    id={`score-${item.key}`}
                    type="number"
                    min="0"
                    max="20"
                    step="1"
                    required
                    placeholder="—"
                    disabled={saving}
                    value={scores[item.key] ?? ""}
                    onChange={(event) =>
                      handleScoreChange(
                        item.key,
                        event.target.value
                      )
                    }
                    className="w-16 rounded-lg border border-border px-2 py-2 text-center text-sm font-bold text-primary outline-none focus:border-primary"
                  />

                  <span className="text-xs text-muted">
                    /20
                  </span>

                </div>

              </div>

              <input
                type="range"
                min="0"
                max="20"
                step="1"
                disabled={saving}
                aria-label={item.label}
                value={scores[item.key] || 0}
                onChange={(event) =>
                  handleScoreChange(
                    item.key,
                    event.target.value
                  )
                }
                className="mt-4 w-full cursor-pointer accent-primary"
              />

              <div className="mt-1 flex justify-between text-xs text-muted">
                <span>0</span>
                <span>5</span>
                <span>10</span>
                <span>15</span>
                <span>20</span>
              </div>

            </div>

          ))}

        </div>

        {/* Grade Summary */}
        <div className="mt-7 border-t border-border pt-5">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm font-semibold">
                Performance Grade
              </p>

              <p className="mt-1 text-xs text-muted">
                {allMarked
                  ? gradeData.performance
                  : "Complete all scores"}
              </p>
            </div>

            {allMarked && (
              <span
                className={`rounded-xl px-4 py-2 text-lg font-bold ${gradeData.color}`}
              >
                {gradeData.grade}
              </span>
            )}

          </div>

          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-background">

            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{
                width: `${totalScore}%`,
              }}
            />

          </div>

        </div>

      </section>

      {/* Personal Feedback */}
      <section className="space-y-5 rounded-2xl border border-border bg-white p-5 shadow-sm">

        <div className="flex items-center gap-2">

          <MessageSquareText
            size={20}
            className="text-primary"
          />

          <h2 className="font-semibold">
            Personal Feedback
          </h2>

        </div>

        {[
          {
            label: "Strengths",
            value: strengths,
            setter: setStrengths,
            max: 2000,
            placeholder: "What did the student do well?",
          },
          {
            label: "Areas for Improvement",
            value: improvements,
            setter: setImprovements,
            max: 2000,
            placeholder: "What should the student improve?",
          },
          {
            label: "Overall Feedback",
            value: feedback,
            setter: setFeedback,
            max: 3000,
            placeholder: "Enter personalized feedback...",
          },
        ].map((item) => (

          <div key={item.label}>

            <label className="mb-2 block text-sm font-medium">
              {item.label}
            </label>

            <textarea
              rows={4}
              disabled={saving}
              value={item.value}
              maxLength={item.max}
              placeholder={item.placeholder}
              onChange={(event) => {
                item.setter(event.target.value);
                markDirty();
              }}
              className="w-full resize-y rounded-xl border border-border p-3 text-sm outline-none focus:border-primary"
            />

            <p className="mt-1 text-right text-xs text-muted">
              {item.value.length}/{item.max}
            </p>

          </div>

        ))}

      </section>

      {/* Save Evaluation */}
      <div className="flex justify-end">

        <button
          type="submit"
          disabled={
            saving ||
            !allMarked ||
            (Boolean(evaluation) && !dirty)
          }
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50 sm:w-auto"
        >

          {saving ? (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          ) : evaluation && !dirty ? (
            <CircleCheck size={18} />
          ) : (
            <Save size={18} />
          )}

          {saving
            ? "Saving..."
            : evaluation && !dirty
            ? "Evaluation Saved"
            : evaluation
            ? "Update Evaluation"
            : "Save Evaluation"}

        </button>

      </div>

    </form>
  );
}