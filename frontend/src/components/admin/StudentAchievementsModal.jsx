import { useEffect, useRef, useState } from "react";

import {
  X,
  Award,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import {
  getStudentAchievements,
} from "../../services/achievementService";

import AchievementCard from "../common/AchievementCard";
import SharedStudentAvatar from "../common/SharedStudentAvatar";

export default function StudentAchievementsModal({
  student,
  onClose,
}) {
  const dialogRef = useRef(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const studentId = student._id;

  // Open accessible native dialog
  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  // Fetch student achievements
  useEffect(() => {
    const controller = new AbortController();

    const fetchAchievements = async () => {
      try {
        setLoading(true);
        setError("");
        setData(null);

        const response = await getStudentAchievements(
          studentId,
          controller.signal
        );

        if (controller.signal.aborted) return;

        setData(response);
      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error.response?.data?.message ||
            "Unable to load student achievements"
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchAchievements();

    return () => controller.abort();
  }, [studentId, retry]);

  const summary = data?.summary || {};
  const stats = data?.stats || {};
  const achievements = data?.achievements || [];

  const completion = Math.max(
    0,
    Math.min(
      100,
      Number(summary.completionPercentage) || 0
    )
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="student-achievements-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="m-auto max-h-[92vh] w-[94vw] max-w-5xl overflow-y-auto rounded-3xl border border-border bg-surface p-0 text-heading shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >

      <div>

        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface p-5">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-primary/10 p-3 text-primary">
              <Award size={24} />
            </div>

            <div>

              <h2
                id="student-achievements-title"
                className="text-lg font-bold"
              >
                Student Achievements
              </h2>

              <p className="mt-1 text-xs text-muted">
                Badges and performance milestones
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close achievements"
            className="rounded-lg p-2 text-muted hover:bg-background"
          >
            <X size={22} />
          </button>

        </div>

        <div className="space-y-5 p-5">

          {/* Student Information */}
          <div className="flex items-center gap-4 rounded-xl border border-border bg-background p-4">

            <SharedStudentAvatar
              studentId={studentId}
              name={data?.student?.name || student.name}
              className="h-14 w-14 shrink-0 text-lg"
            />

            <div className="min-w-0">

              <h3 className="break-words font-semibold">
                {data?.student?.name || student.name}
              </h3>

              <p className="mt-1 text-xs text-muted">
                {data?.student?.studentId ||
                  student.studentId}
              </p>

            </div>

          </div>

          {loading ? (

            <div className="flex min-h-64 flex-col items-center justify-center gap-3">

              <LoaderCircle
                size={32}
                className="animate-spin text-primary"
              />

              <p className="text-sm text-muted">
                Loading achievements...
              </p>

            </div>

          ) : error ? (

            <div className="flex min-h-64 flex-col items-center justify-center gap-4 text-center">

              <AlertCircle
                size={32}
                className="text-danger"
              />

              <p className="text-sm text-danger">
                {error}
              </p>

              <button
                type="button"
                onClick={() =>
                  setRetry((previous) => previous + 1)
                }
                className="rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white"
              >
                Try Again
              </button>

            </div>

          ) : (

            <>

              {/* Achievement Statistics */}
              <section className="grid grid-cols-3 gap-3">

                {[
                  [
                    "Total Badges",
                    summary.totalAchievements ?? 0,
                    "text-heading",
                  ],
                  [
                    "Unlocked",
                    summary.unlockedAchievements ?? 0,
                    "text-success",
                  ],
                  [
                    "Locked",
                    summary.lockedAchievements ?? 0,
                    "text-muted",
                  ],
                ].map(([label, value, color]) => (

                  <div
                    key={label}
                    className="rounded-xl border border-border bg-background p-3 text-center sm:p-4"
                  >

                    <p className="text-xs text-muted">
                      {label}
                    </p>

                    <p className={`mt-2 text-2xl font-bold ${color}`}>
                      {value}
                    </p>

                  </div>

                ))}

              </section>

              {/* Achievement Progress */}
              <section className="rounded-xl border border-border p-4">

                <div className="flex items-center justify-between gap-3">

                  <h3 className="text-sm font-semibold">
                    Overall Progress
                  </h3>

                  <p className="text-sm font-bold text-primary">
                    {completion}%
                  </p>

                </div>

                <div
                  role="progressbar"
                  aria-label="Achievement progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={completion}
                  className="mt-3 h-2.5 overflow-hidden rounded-full bg-background"
                >

                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{
                      width: `${completion}%`,
                    }}
                  />

                </div>

                {/* Performance Stats */}
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">

                  {[
                    ["Results", stats.totalDebates ?? 0],
                    ["Highest Score", stats.highestScore ?? "—"],
                    ["Average Score", stats.averageScore ?? "—"],
                    ["Best Speaker", stats.bestSpeakerAwards ?? 0],
                  ].map(([label, value]) => (

                    <div
                      key={label}
                      className="rounded-lg bg-background p-3"
                    >

                      <p className="text-xs text-muted">
                        {label}
                      </p>

                      <p className="mt-1 text-lg font-bold">
                        {value}
                      </p>

                    </div>

                  ))}

                </div>

              </section>

              {/* Achievement Cards */}
              <section>

                <h3 className="mb-4 font-semibold">
                  Badge Collection
                </h3>

                {achievements.length ? (

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

                    {achievements.map((achievement) => (

                      <AchievementCard
                        key={achievement.id}
                        achievement={achievement}
                      />

                    ))}

                  </div>

                ) : (

                  <p className="py-5 text-center text-sm text-muted">
                    No achievements found.
                  </p>

                )}

              </section>

            </>

          )}

        </div>

        {/* Footer */}
        <div className="border-t border-border p-5">

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-border px-4 py-3 text-sm font-medium hover:bg-background"
          >
            Close
          </button>

        </div>

      </div>

    </dialog>
  );
}