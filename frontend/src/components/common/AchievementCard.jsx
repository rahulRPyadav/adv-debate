import {
  Medal,
  Flame,
  ShieldCheck,
  Target,
  Star,
  Mic,
  Crown,
  Trophy,
  LockKeyhole,
  CircleCheck,
} from "lucide-react";

const badgeStyles = {
  "first-debate": {
    icon: Medal,
    color: "text-primary",
    background: "bg-primary/10",
  },

  "active-debater": {
    icon: Flame,
    color: "text-orange-500",
    background: "bg-orange-500/10",
  },

  "experienced-debater": {
    icon: ShieldCheck,
    color: "text-violet-500",
    background: "bg-violet-500/10",
  },

  "high-scorer": {
    icon: Target,
    color: "text-green-500",
    background: "bg-green-500/10",
  },

  "outstanding-performer": {
    icon: Star,
    color: "text-amber-500",
    background: "bg-amber-500/10",
  },

  "best-speaker": {
    icon: Mic,
    color: "text-blue-500",
    background: "bg-blue-500/10",
  },

  champion: {
    icon: Crown,
    color: "text-yellow-500",
    background: "bg-yellow-500/10",
  },

  "master-debater": {
    icon: Trophy,
    color: "text-rose-500",
    background: "bg-rose-500/10",
  },
};

const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatNumber = (value) =>
  Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

export default function AchievementCard({
  achievement,
}) {
  const unlocked = achievement.unlocked;

  const style =
    badgeStyles[achievement.id] ||
    badgeStyles["first-debate"];

  const Icon = style.icon;

  const percentage = Math.min(
    100,
    Math.max(0, Number(achievement.percentage) || 0)
  );

  const unlockedDate = formatDate(
    achievement.unlockedAt
  );

  return (
    <article
      className={`relative flex flex-col rounded-2xl border bg-surface p-5 transition ${
        unlocked
          ? "border-primary/30 shadow-sm hover:shadow-md"
          : "border-border"
      }`}
    >

      {/* Status */}
      <div className="absolute right-4 top-4">

        {unlocked ? (

          <CircleCheck
            size={19}
            className="text-success"
            aria-label="Unlocked"
          />

        ) : (

          <LockKeyhole
            size={17}
            className="text-muted"
            aria-label="Locked"
          />

        )}

      </div>

      {/* Achievement Icon */}
      <div
        className={`mb-4 flex h-16 w-16 items-center justify-center rounded-2xl ${
          unlocked
            ? `${style.background} ${style.color}`
            : "bg-background text-muted"
        }`}
      >

        <Icon size={32} aria-hidden="true" />

      </div>

      {/* Achievement Details */}
      <h3 className="font-semibold">
        {achievement.title}
      </h3>

      <p className="mt-2 flex-1 text-xs leading-relaxed text-muted">
        {achievement.description}
      </p>

      {/* Progress */}
      <div className="mt-5">

        <div className="mb-2 flex items-center justify-between gap-2 text-xs">

          <span className="text-muted">
            Progress
          </span>

          <span className="font-semibold text-heading">
            {formatNumber(achievement.progress)} /{" "}
            {formatNumber(achievement.target)}{" "}
            {achievement.unit}
          </span>

        </div>

        <div
          role="progressbar"
          aria-label={`${achievement.title} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percentage}
          className="h-2 overflow-hidden rounded-full bg-background"
        >

          <div
            className={`h-full rounded-full transition-all duration-500 ${
              unlocked ? "bg-success" : "bg-primary"
            }`}
            style={{
              width: `${percentage}%`,
            }}
          />

        </div>

      </div>

      {/* Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">

        <span
          className={`rounded-md px-2.5 py-1 text-[10px] font-semibold ${
            unlocked
              ? "bg-success/10 text-success"
              : "bg-background text-muted"
          }`}
        >
          {unlocked ? "Unlocked" : "Locked"}
        </span>

        <span className="text-[10px] text-muted">
          {unlocked && unlockedDate
            ? unlockedDate
            : `${percentage}% completed`}
        </span>

      </div>

    </article>
  );
}