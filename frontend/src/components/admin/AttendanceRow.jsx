
import { Check, X } from "lucide-react";

export default function AttendanceRow({
  student,
  team,
  status,
  onChange,
  disabled = false,
  showTeam = true,
}) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 border-b border-border px-3 py-2.5 last:border-b-0 sm:gap-3">

      {/* Student Information */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5">

        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary sm:h-9 sm:w-9">

          {student.name?.charAt(0).toUpperCase() || "S"}

        </div>

        <div className="min-w-0 flex-1">

          <p
            title={student.name}
            className="truncate text-xs font-semibold text-heading sm:text-sm"
          >
            {student.name}
          </p>

          <p className="mt-0.5 truncate text-[10px] text-muted sm:text-xs">

            {student.studentId || "Student"}

            {showTeam && team
              ? ` · Team ${team}`
              : ""}

          </p>

        </div>

      </div>

      {/* Attendance Controls */}
      <div
        role="group"
        aria-label={`Attendance for ${student.name}`}
        className="flex shrink-0 items-center gap-1.5"
      >

        <button
          type="button"
          disabled={disabled}
          aria-pressed={status === "present"}
          aria-label={`Mark ${student.name} present`}
          onClick={() =>
            onChange(student._id, "present")
          }
          className={`flex items-center justify-center gap-1 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-60 sm:text-xs ${
            status === "present"
              ? "border-success/50 bg-success/10 text-heading"
              : "border-border bg-surface text-muted hover:bg-success/10"
          }`}
        >

          <Check
            size={14}
            className={
              status === "present"
                ? "text-success"
                : ""
            }
          />

          Present

        </button>

        <button
          type="button"
          disabled={disabled}
          aria-pressed={status === "absent"}
          aria-label={`Mark ${student.name} absent`}
          onClick={() =>
            onChange(student._id, "absent")
          }
          className={`flex items-center justify-center gap-1 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition disabled:cursor-not-allowed disabled:opacity-60 sm:text-xs ${
            status === "absent"
              ? "border-danger/50 bg-danger/10 text-heading"
              : "border-border bg-surface text-muted hover:bg-danger/10"
          }`}
        >

          <X
            size={14}
            className={
              status === "absent"
                ? "text-danger"
                : ""
            }
          />

          Absent

        </button>

      </div>

    </div>
  );
}
