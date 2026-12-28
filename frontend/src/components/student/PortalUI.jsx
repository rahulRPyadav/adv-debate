import {
  RefreshCw,
  LoaderCircle,
  Inbox,
  CalendarDays,
  Clock,
  Users,
} from "lucide-react";

export const formatDate = (date) =>
  date ? String(date).slice(0, 10).split("-").reverse().join("/") : "—";

export const formatTime = (time) => {
  if (!time) return "—";

  const [hours, minutes] = time.split(":").map(Number);

  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${
    hours >= 12 ? "PM" : "AM"
  }`;
};

export function PageHeader({
  title,
  description,
  onRefresh,
}) {
  return (
    <div className="flex items-start justify-between gap-4">

      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h1>

        <p className="mt-2 text-sm text-muted">
          {description}
        </p>
      </div>

      {onRefresh && (
        <button
          onClick={onRefresh}
          aria-label="Refresh page data"
          className="rounded-xl border border-border bg-white p-3 text-primary"
        >
          <RefreshCw size={19} />
        </button>
      )}

    </div>
  );
}

export function Card({ children, className = "" }) {
  return (
    <section
      className={`rounded-2xl border border-border bg-white p-5 ${className}`}
    >
      {children}
    </section>
  );
}

export function EmptyState({
  title = "No Records Found",
  description = "Records will appear here when available.",
}) {
  return (
    <Card className="flex min-h-56 flex-col items-center justify-center text-center">

      <Inbox size={36} className="text-muted" />

      <h3 className="mt-4 font-semibold">
        {title}
      </h3>

      <p className="mt-2 text-sm text-muted">
        {description}
      </p>

    </Card>
  );
}

export function DataState({
  loading,
  error,
  refresh,
  children,
}) {
  if (loading) {
    return (
      <Card className="flex min-h-64 items-center justify-center">

        <LoaderCircle
          size={32}
          className="animate-spin text-primary"
        />

      </Card>
    );
  }

  if (error) {
    return (
      <Card className="text-center">

        <p className="text-sm text-danger">
          {error}
        </p>

        <button
          onClick={refresh}
          className="mt-4 text-sm font-semibold text-primary"
        >
          Try Again
        </button>

      </Card>
    );
  }

  return children;
}

export function StatusBadge({ status }) {
  const colors = {
    upcoming: "bg-blue-50 text-blue-600",
    ongoing: "bg-orange-50 text-orange-600",
    completed: "bg-green-50 text-green-600",
    cancelled: "bg-red-50 text-red-600",
    present: "bg-green-50 text-green-600",
    absent: "bg-red-50 text-red-600",
    Won: "bg-green-50 text-green-600",
    Lost: "bg-red-50 text-red-600",
    Draw: "bg-gray-100 text-gray-600",
  };

  return (
    <span
      className={`inline-flex rounded-lg px-3 py-1 text-xs font-medium capitalize ${
        colors[status] || "bg-background text-muted"
      }`}
    >
      {status || "Pending"}
    </span>
  );
}

export function TeamDetails({ debate }) {
  if (!debate.myTeam) {
    return (
      <div className="rounded-xl bg-background p-4 text-sm text-muted">
        Team assignment is pending.
      </div>
    );
  }

  return (
    <div className="space-y-4">

      <div
        className={`rounded-xl p-4 ${
          debate.myTeam === "A"
            ? "bg-blue-50 text-blue-700"
            : "bg-[#f8eee7] text-primary"
        }`}
      >
        <p className="text-xs">Your Assigned Side</p>

        <p className="mt-1 font-semibold">
          Team {debate.myTeam} — {debate.assignedSide}
        </p>
      </div>

      <h4 className="text-sm font-semibold">
        Team Members
      </h4>

      <div className="grid gap-2 sm:grid-cols-2">

        {(debate.teammates || []).map((member) => (
          <div
            key={member._id}
            className="flex items-center gap-3 rounded-xl bg-background p-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white font-semibold text-primary">
              {member.name?.charAt(0)}
            </div>

            <div>
              <p className="text-sm font-medium">
                {member.name}
              </p>

              <p className="text-xs text-muted">
                {member.studentId}
              </p>
            </div>

          </div>
        ))}

      </div>

    </div>
  );
}

export function DebateCard({
  debate,
  showTeam = false,
}) {
  return (
    <Card>

      <div className="flex items-start justify-between gap-3">

        <h3 className="font-semibold">
          {debate.topic}
        </h3>

        <StatusBadge status={debate.status} />

      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">

        <span className="flex items-center gap-2">
          <CalendarDays size={16} />
          {formatDate(debate.date)}
        </span>

        <span className="flex items-center gap-2">
          <Clock size={16} />
          {formatTime(debate.time)} · {debate.duration} min
        </span>

        <span className="flex items-center gap-2">
          <Users size={16} />
          {debate.totalParticipants} participants
        </span>

      </div>

      {debate.description && (
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
          {debate.description}
        </p>
      )}

      <div className="mt-5 border-t border-border pt-4">

        {showTeam ? (
          <TeamDetails debate={debate} />
        ) : (
          <p className="text-sm font-medium text-primary">

            {debate.myTeam
              ? `Team ${debate.myTeam} — ${debate.assignedSide}`
              : "Team not assigned yet"}

          </p>
        )}

      </div>

    </Card>
  );
}

export function FeedbackCard({ item }) {
  return (
    <Card>

      <div className="flex items-start justify-between gap-4">

        <div>
          <h3 className="font-semibold">{item.topic}</h3>

          <p className="mt-2 text-xs text-muted">
            {formatDate(item.date)}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-2xl font-bold text-primary">
            {item.totalScore}/100
          </p>

          <p className="text-xs text-muted">
            Grade {item.grade}
          </p>
        </div>

      </div>

      <div className="mt-5 space-y-4">

        {item.strengths && (
          <div className="rounded-xl bg-green-50 p-4">
            <h4 className="text-sm font-semibold text-success">
              Your Strengths
            </h4>

            <p className="mt-2 whitespace-pre-wrap break-words text-sm">
              {item.strengths}
            </p>
          </div>
        )}

        {item.improvements && (
          <div className="rounded-xl bg-[#f8eee7] p-4">
            <h4 className="text-sm font-semibold text-primary">
              Areas for Improvement
            </h4>

            <p className="mt-2 whitespace-pre-wrap break-words text-sm">
              {item.improvements}
            </p>
          </div>
        )}

        <div className="rounded-xl bg-background p-4">

          <h4 className="text-sm font-semibold">
            Evaluator Feedback
          </h4>

          <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted">
            {item.feedback || "No additional feedback provided."}
          </p>

        </div>

      </div>

    </Card>
  );
}