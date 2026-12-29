import {
  MessagesSquare,
  CalendarDays,
  Clock,
  Timer,
  Users,
  Pencil,
  Play,
  CircleCheck,
  XCircle,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
} from "lucide-react";

import { useState } from "react";
import SharedStudentAvatar from "../common/SharedStudentAvatar";

const statusStyles = {
  upcoming: "bg-blue-50 text-blue-700",
  ongoing: "bg-orange-50 text-orange-700",
  completed: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-700",
};

export default function DebateCard({
  debate,
  onEdit,
  onStatusChange,
  updating,
}) {
  const [expanded, setExpanded] = useState(false);

  const formattedDate = new Date(
    `${debate.date}T00:00:00`
  ).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const formattedTime = new Date(
    `${debate.date}T${debate.time}:00`
  ).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return (
    <article className="rounded-2xl border border-border bg-white p-5 shadow-sm transition hover:shadow-md">

      {/* Header */}
      <div className="flex items-start gap-3">

        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f8eee7] text-primary">
          <MessagesSquare size={23} />
        </div>

        <div className="min-w-0 flex-1">

          <h3 className="break-words text-base font-bold">
            {debate.topic}
          </h3>

          <p className="mt-1 text-xs text-muted">
            Daily Debate
          </p>

        </div>

        <span
          className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize ${statusStyles[debate.status]}`}
        >
          {debate.status}
        </span>

      </div>

      {/* Information */}
      <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-background p-4 text-xs text-muted">

        <div className="flex items-center gap-2">
          <CalendarDays size={16} />
          {formattedDate}
        </div>

        <div className="flex items-center gap-2">
          <Clock size={16} />
          {formattedTime}
        </div>

        <div className="flex items-center gap-2">
          <Timer size={16} />
          {debate.duration} minutes
        </div>

        <div className="flex items-center gap-2">
          <Users size={16} />
          {debate.participants?.length || 0} Students
        </div>

      </div>

      {/* Details */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="mt-4 flex w-full items-center justify-between text-sm font-medium text-primary"
      >
        {expanded ? "Hide Details" : "View Details"}

        {expanded ? (
          <ChevronUp size={18} />
        ) : (
          <ChevronDown size={18} />
        )}
      </button>

      {expanded && (
        <div className="mt-4 space-y-4 border-t border-border pt-4">

          <div>
            <h4 className="mb-2 text-sm font-semibold">
              Description
            </h4>

            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
              {debate.description || "No description provided."}
            </p>
          </div>

          {/* Participants */}
          <div>

            <h4 className="mb-3 text-sm font-semibold">
              Participants
            </h4>

            {debate.participants?.length ? (

              <div className="flex flex-wrap gap-2">

                {debate.participants.map((student) => (

                  <div
                    key={student._id}
                    className="flex max-w-full items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs"
                  >
                    <SharedStudentAvatar
                      studentId={student._id}
                      name={student.name}
                      className="h-8 w-8 text-xs"
                    />

                    <span className="min-w-0 break-words font-medium">
                      {student.name}
                    </span>

                  </div>

                ))}

              </div>

            ) : (

              <p className="text-xs text-muted">
                No participants selected.
              </p>

            )}

          </div>

        </div>
      )}

      {/* Actions */}
      {(debate.status === "upcoming" ||
        debate.status === "ongoing") && (

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">

          {updating ? (

            <div className="flex items-center gap-2 text-sm text-primary">
              <LoaderCircle
                size={17}
                className="animate-spin"
              />
              Updating...
            </div>

          ) : (

            <>

              {debate.status === "upcoming" && (
                <>
                  <button
                    onClick={() => onEdit(debate)}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-xs font-medium hover:bg-background"
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    onClick={() =>
                      onStatusChange(debate, "ongoing")
                    }
                    className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover"
                  >
                    <Play size={15} />
                    Start Debate
                  </button>
                </>
              )}

              {debate.status === "ongoing" && (

                <button
                  onClick={() =>
                    onStatusChange(debate, "completed")
                  }
                  className="flex items-center gap-2 rounded-lg bg-success px-3 py-2.5 text-xs font-semibold text-white"
                >
                  <CircleCheck size={15} />
                  Complete
                </button>

              )}

              <button
                onClick={() =>
                  onStatusChange(debate, "cancelled")
                }
                className="ml-auto flex items-center gap-2 rounded-lg border border-red-100 px-3 py-2.5 text-xs font-medium text-danger hover:bg-red-50"
              >
                <XCircle size={15} />
                Cancel
              </button>

            </>

          )}

        </div>

      )}

    </article>
  );
}