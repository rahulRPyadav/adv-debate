
import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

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
  EllipsisVertical,
} from "lucide-react";

import SharedStudentAvatar from "../common/SharedStudentAvatar";

import {
  formatDate,
  formatTime,
} from "../student/PortalUI";

const statusStyles = {
  upcoming: "bg-blue-50 text-blue-700",
  ongoing: "bg-orange-50 text-orange-700",
  completed: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-700",
};

// ==========================================
// COMPACT DEBATE CARD
// ==========================================

export default function DebateCard({
  debate,
  onEdit,
  onStatusChange,
  updating,
  actionsDisabled = false,
}) {
  const [expanded, setExpanded] =
    useState(false);

  const [menuOpen, setMenuOpen] =
    useState(false);

  const menuRef = useRef(null);
  const menuButtonRef = useRef(null);

  const menuId = useId();
  const detailsId = useId();

  const participants = debate.participants || [];

  const isUpcoming =
    debate.status === "upcoming";

  const isOngoing =
    debate.status === "ongoing";

  const hasActions = isUpcoming || isOngoing;

  // ==========================================
  // CLOSE ACTION MENU
  // ==========================================

  useEffect(() => {
    if (!menuOpen) return;

    const handleOutsideClick = (event) => {
      if (
        !menuRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };

  }, [menuOpen]);

  // ==========================================
  // DEBATE ACTIONS
  // ==========================================

  const handleEdit = () => {
    setMenuOpen(false);
    onEdit(debate);
  };

  const handleStatusChange = (status) => {
    setMenuOpen(false);
    onStatusChange(debate, status);
  };

  return (
    <article className="min-w-0 rounded-xl border border-border bg-surface transition hover:border-primary/30">

      {/* Main Debate Row */}
      <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">

        {/* Debate Information */}
        <div className="flex min-w-0 flex-1 items-start gap-3">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">

            <MessagesSquare size={20} />

          </div>

          <div className="min-w-0 flex-1">

            <h3 className="break-words text-sm font-semibold text-heading sm:text-base">
              {debate.topic}
            </h3>

            {/* Compact Metadata */}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">

              <span className="flex items-center gap-1.5">

                <CalendarDays size={13} />

                {formatDate(debate.date)}

              </span>

              <span className="flex items-center gap-1.5">

                <Clock size={13} />

                {formatTime(debate.time)}

              </span>

              <span className="flex items-center gap-1.5">

                <Timer size={13} />

                {debate.duration} min

              </span>

              <span className="flex items-center gap-1.5">

                <Users size={13} />

                {participants.length} students

              </span>

            </div>

          </div>

        </div>

        {/* Status and Controls */}
        <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">

          <span
            className={`rounded-full px-2.5 py-1.5 text-[11px] font-semibold capitalize ${
              statusStyles[debate.status] ||
              "bg-background text-muted"
            }`}
          >
            {debate.status}
          </span>

          {/* Details Button */}
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={detailsId}
            onClick={() =>
              setExpanded((previous) => !previous)
            }
            title={
              expanded
                ? "Hide details"
                : "View details"
            }
            className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-2 text-xs font-medium text-muted transition hover:bg-background hover:text-primary"
          >

            <span className="hidden md:inline">

              {expanded ? "Hide" : "Details"}

            </span>

            {expanded ? (
              <ChevronUp size={16} />
            ) : (
              <ChevronDown size={16} />
            )}

          </button>

          {/* Actions Menu */}
          {hasActions && (

            <div
              ref={menuRef}
              className="relative"
            >

              <button
                ref={menuButtonRef}
                type="button"
                disabled={
                  updating || actionsDisabled
                }
                aria-label="Debate actions"
                aria-expanded={menuOpen}
                aria-controls={menuId}
                onClick={() =>
                  setMenuOpen(
                    (previous) => !previous
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted transition hover:bg-background hover:text-primary disabled:opacity-50"
              >

                {updating ? (

                  <LoaderCircle
                    size={17}
                    className="animate-spin text-primary"
                  />

                ) : (

                  <EllipsisVertical size={18} />

                )}

              </button>

              {menuOpen &&
                !updating &&
                !actionsDisabled && (

                <div
                  id={menuId}
                  className="absolute right-0 top-full z-20 mt-2 w-48 rounded-xl border border-border bg-surface p-1.5 shadow-lg"
                >

                  {isUpcoming && (

                    <>

                      <button
                        type="button"
                        onClick={handleEdit}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-heading hover:bg-background"
                      >

                        <Pencil size={15} />

                        Edit Debate

                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleStatusChange(
                            "ongoing"
                          )
                        }
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-primary hover:bg-primary-soft"
                      >

                        <Play size={15} />

                        Start Debate

                      </button>

                    </>

                  )}

                  {isOngoing && (

                    <button
                      type="button"
                      onClick={() =>
                        handleStatusChange(
                          "completed"
                        )
                      }
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-heading hover:bg-success/10"
                    >

                      <CircleCheck
                        size={15}
                        className="text-success"
                      />

                      Complete Debate

                    </button>

                  )}

                  <div className="my-1 border-t border-border" />

                  <button
                    type="button"
                    onClick={() =>
                      handleStatusChange(
                        "cancelled"
                      )
                    }
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-danger hover:bg-danger/10"
                  >

                    <XCircle size={15} />

                    Cancel Debate

                  </button>

                </div>

              )}

            </div>

          )}

        </div>

      </div>

      {/* Expanded Debate Details */}
      {expanded && (

        <div
          id={detailsId}
          className="space-y-4 border-t border-border bg-background/50 p-4"
        >

          {/* Description */}
          <div>

            <h4 className="mb-1.5 text-xs font-semibold text-heading">
              Description
            </h4>

            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">

              {debate.description ||
                "No description provided."}

            </p>

          </div>

          {/* Participants */}
          <div>

            <h4 className="mb-2.5 text-xs font-semibold text-heading">

              Participants ({participants.length})

            </h4>

            {participants.length > 0 ? (

              <div className="grid grid-cols-2 gap-2 md:grid-cols-3 2xl:grid-cols-4">

                {participants.map((student) => (

                  <div
                    key={student._id}
                    className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2"
                  >

                    <SharedStudentAvatar
                      studentId={student._id}
                      name={student.name}
                      className="h-7 w-7 shrink-0 text-xs"
                    />

                    <span
                      title={student.name}
                      className="min-w-0 truncate text-xs font-medium text-heading"
                    >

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

    </article>
  );
}
