import {
  Check,
  X,
} from "lucide-react";

export default function AttendanceRow({
  student,
  team,
  status,
  onChange,
  disabled = false,
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-border p-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">

      {/* Student Information */}
      <div className="flex min-w-0 items-center gap-3">

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f8eee7] text-sm font-bold text-primary">
          {student.name.charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0">

          <p className="truncate text-sm font-semibold">
            {student.name}
          </p>

          <p className="mt-1 text-xs text-muted">
            {student.studentId || "Student"}
          </p>

        </div>

        <span
          className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
            team === "A"
              ? "bg-blue-50 text-blue-700"
              : "bg-[#f8eee7] text-primary"
          }`}
        >
          Team {team}
        </span>

      </div>

      {/* Attendance Controls */}
      <div className="flex shrink-0 gap-2">

        <button
          type="button"
          disabled={disabled}
          aria-pressed={status === "present"}
          onClick={() => onChange(student._id, "present")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold transition disabled:opacity-60 sm:flex-none ${
            status === "present"
              ? "border-green-500 bg-green-50 text-green-700"
              : "border-border bg-white text-muted hover:bg-green-50"
          }`}
        >
          <Check size={16} />
          Present
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-pressed={status === "absent"}
          onClick={() => onChange(student._id, "absent")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold transition disabled:opacity-60 sm:flex-none ${
            status === "absent"
              ? "border-red-500 bg-red-50 text-red-700"
              : "border-border bg-white text-muted hover:bg-red-50"
          }`}
        >
          <X size={16} />
          Absent
        </button>

      </div>

    </div>
  );
}