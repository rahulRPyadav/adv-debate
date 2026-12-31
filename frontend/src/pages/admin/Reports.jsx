
import { useRef, useState } from "react";

import {
  UserRound,
  MessagesSquare,
  ClipboardCheck,
  ChartNoAxesCombined,
  Trophy,
  CalendarDays,
  Download,
  FileText,
  LoaderCircle,
  ShieldCheck,
  Info,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";
import useStudentData from "../../hooks/useStudentData";

import {
  DataState,
  formatDate,
} from "../../components/student/PortalUI";

import {
  getReportOptions,
  getStudentReport,
  getDebateReport,
  getAttendanceReport,
  getPerformanceReport,
  getLeaderboardReport,
  getMonthlyReport,
} from "../../services/reportService";

// ==========================================
// REPORT CONFIGURATION
// ==========================================

const reportTypes = [
  {
    id: "student",
    title: "Student Report",
    description:
      "Individual student profile, attendance, evaluation history and feedback.",
    icon: UserRound,
    selection: "student",
  },
  {
    id: "debate",
    title: "Debate Report",
    description:
      "Debate information, assigned teams, attendance, scores and published rankings.",
    icon: MessagesSquare,
    selection: "debate",
  },
  {
    id: "attendance",
    title: "Attendance Report",
    description:
      "Complete attendance records with present, absent and attendance percentages.",
    icon: ClipboardCheck,
  },
  {
    id: "performance",
    title: "Performance Report",
    description:
      "Overall student evaluations, average scores and skill analysis.",
    icon: ChartNoAxesCombined,
  },
  {
    id: "leaderboard",
    title: "Leaderboard Report",
    description:
      "Official student rankings, average scores, wins and best speaker awards.",
    icon: Trophy,
  },
  {
    id: "monthly",
    title: "Monthly Report",
    description:
      "Monthly debate activity, attendance, evaluations and published results.",
    icon: CalendarDays,
    selection: "month",
  },
];

const getCurrentMonth = () => {
  const date = new Date();

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
};

const inputClass =
  "w-full min-w-0 rounded-xl border border-border bg-background px-3.5 py-3 text-sm text-heading outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50";

// ==========================================
// COMPACT STATISTICS
// ==========================================

function ReportStatistics({ students, debates }) {
  const statistics = [
    {
      title: "Available Reports",
      value: reportTypes.length,
      icon: FileText,
    },
    {
      title: "Student Records",
      value: students.length,
      icon: UserRound,
    },
    {
      title: "Debate Records",
      value: debates.length,
      icon: MessagesSquare,
    },
  ];

  return (
    <section className="grid grid-cols-3 gap-2 sm:gap-4">

      {statistics.map(({ title, value, icon: Icon }) => (

        <div
          key={title}
          className="flex min-w-0 flex-col gap-2 rounded-2xl border border-border bg-surface p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-4"
        >

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary sm:h-11 sm:w-11">

            <Icon size={20} />

          </div>

          <div className="min-w-0">

            <p className="text-[11px] font-medium text-muted sm:text-sm">
              {title}
            </p>

            <p className="mt-1 text-xl font-bold text-heading sm:text-2xl">
              {value}
            </p>

          </div>

        </div>

      ))}

    </section>
  );
}

// ==========================================
// REPORT TYPE NAVIGATION
// ==========================================

function ReportNavigation({
  activeReport,
  onSelect,
  busy,
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-border bg-surface p-3">

      <h2 className="px-2 pb-3 pt-1 text-sm font-semibold text-heading">
        Report Types
      </h2>

      <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">

        {reportTypes.map((report) => {
          const Icon = report.icon;

          const selected =
            activeReport === report.id;

          return (
            <button
              key={report.id}
              type="button"
              disabled={busy}
              aria-pressed={selected}
              onClick={() => onSelect(report.id)}
              className={`flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-3 text-left transition disabled:cursor-not-allowed ${
                selected
                  ? "border-primary/30 bg-primary-soft text-primary"
                  : "border-transparent text-muted hover:bg-background hover:text-heading"
              }`}
            >

              <Icon
                size={19}
                className="shrink-0"
              />

              <span className="min-w-0 flex-1 text-xs font-medium sm:text-sm">
                {report.title}
              </span>

              <ChevronRight
                size={16}
                className={`hidden shrink-0 lg:block ${
                  selected
                    ? "text-primary"
                    : "text-muted"
                }`}
              />

            </button>
          );
        })}

      </div>

    </section>
  );
}

// ==========================================
// REPORT GENERATOR
// ==========================================

function ReportGenerator({
  report,
  students,
  debates,
  selections,
  onSelectionChange,
  generating,
  onGenerate,
}) {
  const Icon = report.icon;

  const busy = Boolean(generating);

  const isGenerating =
    generating === report.id;

  const selectedValue = report.selection
    ? selections[report.selection]
    : "";

  const selectionMissing =
    report.selection === "student"
      ? !students.some(
          (student) =>
            String(student._id) === selectedValue
        )
      : report.selection === "debate"
        ? !debates.some(
            (debate) =>
              String(debate._id) === selectedValue
          )
        : report.selection === "month"
          ? !/^\d{4}-(0[1-9]|1[0-2])$/.test(
              selectedValue
            )
          : false;

  const handleSubmit = (event) => {
    event.preventDefault();

    if (busy || selectionMissing) return;

    onGenerate(report.id, selectedValue);
  };

  return (
    <section className="min-w-0 rounded-2xl border border-border bg-surface">

      {/* Report Header */}
      <div className="flex items-start gap-3 border-b border-border p-4 sm:p-5">

        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">

          <Icon size={24} />

        </div>

        <div className="min-w-0 flex-1">

          <h2 className="text-base font-semibold text-heading sm:text-lg">
            {report.title}
          </h2>

          <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
            {report.description}
          </p>

        </div>

        <span className="hidden shrink-0 items-center gap-1.5 rounded-lg bg-background px-2.5 py-1.5 text-xs font-medium text-muted sm:flex">

          <FileText size={14} />

          PDF

        </span>

      </div>

      {/* Report Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 p-4 sm:p-5"
      >

        {/* Student Selection */}
        {report.selection === "student" && (

          <div>

            <label
              htmlFor="report-student"
              className="mb-2 block text-sm font-medium text-heading"
            >
              Select Student
            </label>

            <select
              id="report-student"
              required
              disabled={busy || !students.length}
              value={selections.student}
              onChange={(event) =>
                onSelectionChange(
                  "student",
                  event.target.value
                )
              }
              className={inputClass}
            >

              <option value="">
                {students.length
                  ? "Choose a student"
                  : "No students available"}
              </option>

              {students.map((student) => (

                <option
                  key={student._id}
                  value={student._id}
                >
                  {student.name}
                  {student.studentId
                    ? ` (${student.studentId})`
                    : ""}
                </option>

              ))}

            </select>

          </div>

        )}

        {/* Debate Selection */}
        {report.selection === "debate" && (

          <div>

            <label
              htmlFor="report-debate"
              className="mb-2 block text-sm font-medium text-heading"
            >
              Select Debate
            </label>

            <select
              id="report-debate"
              required
              disabled={busy || !debates.length}
              value={selections.debate}
              onChange={(event) =>
                onSelectionChange(
                  "debate",
                  event.target.value
                )
              }
              className={inputClass}
            >

              <option value="">
                {debates.length
                  ? "Choose a debate"
                  : "No debates available"}
              </option>

              {debates.map((debate) => (

                <option
                  key={debate._id}
                  value={debate._id}
                >
                  {debate.topic}
                  {debate.date
                    ? ` - ${formatDate(debate.date)}`
                    : ""}
                </option>

              ))}

            </select>

          </div>

        )}

        {/* Month Selection */}
        {report.selection === "month" && (

          <div>

            <label
              htmlFor="report-month"
              className="mb-2 block text-sm font-medium text-heading"
            >
              Select Month
            </label>

            <input
              id="report-month"
              type="month"
              required
              disabled={busy}
              value={selections.month}
              onChange={(event) =>
                onSelectionChange(
                  "month",
                  event.target.value
                )
              }
              className={inputClass}
            />

          </div>

        )}

        {/* All Records Information */}
        {!report.selection && (

          <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">

            <Info
              size={18}
              className="shrink-0 text-primary"
            />

            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              This report includes all available valid records.
              No additional selection is required.
            </p>

          </div>

        )}

        {/* File Information */}
        <div className="divide-y divide-border rounded-xl border border-border">

          {[
            ["File Format", "PDF Document"],
            ["Page Size", "A4 Portrait"],
            ["Access Level", "Administrator"],
          ].map(([label, value]) => (

            <div
              key={label}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5"
            >

              <p className="text-xs text-muted">
                {label}
              </p>

              <p className="text-xs font-medium text-heading sm:text-sm">
                {value}
              </p>

            </div>

          ))}

        </div>

        {/* Generate PDF */}
        <button
          type="submit"
          disabled={busy || selectionMissing}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >

          {isGenerating ? (

            <LoaderCircle
              size={18}
              className="animate-spin"
            />

          ) : (

            <Download size={18} />

          )}

          {isGenerating
            ? "Generating PDF..."
            : "Generate PDF"}

        </button>

      </form>

    </section>
  );
}

// ==========================================
// SECURITY INFORMATION
// ==========================================

function ReportInformation() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-surface px-4 py-3">

      <ShieldCheck
        size={20}
        className="shrink-0 text-primary"
      />

      <div className="min-w-0">

        <p className="text-xs font-semibold text-heading sm:text-sm">
          Official Internal Reports
        </p>

        <p className="mt-1 text-xs leading-relaxed text-muted">
          Reports use current database records. Evaluation
          reports may include unpublished evaluations.
          Keep downloaded student information secure.
        </p>

      </div>

    </div>
  );
}

// ==========================================
// MAIN REPORTS PAGE
// ==========================================

export default function Reports() {
  const { user } = useAuth();

  const state = useStudentData(getReportOptions);

  const [activeReport, setActiveReport] =
    useState("student");

  const [generating, setGenerating] =
    useState(null);

  const generatingRef = useRef(false);

  const [selections, setSelections] = useState(() => ({
    student: "",
    debate: "",
    month: getCurrentMonth(),
  }));

  const students = state.data?.students || [];
  const debates = state.data?.debates || [];

  const selectedReport =
    reportTypes.find(
      (report) => report.id === activeReport
    ) || reportTypes[0];

  const busy = Boolean(generating);

  // ==========================================
  // UPDATE REPORT SELECTION
  // ==========================================

  const handleSelectionChange = (key, value) => {
    setSelections((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  // ==========================================
  // GENERATE PDF REPORT
  // ==========================================

  const handleGenerate = async (type, value) => {
    if (generatingRef.current) return;

    generatingRef.current = true;

    try {
      setGenerating(type);

      let report;

      switch (type) {
        case "student":
          report = await getStudentReport(value);
          break;

        case "debate":
          report = await getDebateReport(value);
          break;

        case "attendance":
          report = await getAttendanceReport();
          break;

        case "performance":
          report = await getPerformanceReport();
          break;

        case "leaderboard":
          report = await getLeaderboardReport();
          break;

        case "monthly":
          report = await getMonthlyReport(value);
          break;

        default:
          throw new Error("Invalid report type");
      }

      // Load PDF library only when needed
      const { generatePDF } = await import(
        "../../utils/pdfGenerator"
      );

      await generatePDF(report, user?.name);

      toast.success("PDF generated successfully");

    } catch (error) {

      console.error("Report generation:", error);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to generate report"
      );

    } finally {

      generatingRef.current = false;

      setGenerating(null);

    }
  };

  return (
    <div className="w-full min-w-0 space-y-4">

      {/* Compact Page Header */}
      <header className="flex items-center justify-between gap-3">

        <div className="min-w-0">

          <h1 className="text-xl font-bold tracking-tight text-heading sm:text-2xl">
            Reports Center
          </h1>

          <p className="mt-1 text-xs text-muted sm:text-sm">
            Generate and download debate management reports.
          </p>

        </div>

        <button
          type="button"
          onClick={() => state.refresh()}
          disabled={busy || state.loading}
          aria-label="Refresh reports"
          title="Refresh reports"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted transition hover:border-primary hover:text-primary disabled:opacity-50"
        >

          <RefreshCw
            size={18}
            className={
              state.loading ? "animate-spin" : ""
            }
          />

        </button>

      </header>

      <DataState {...state}>

        {state.data && (

          <div className="space-y-4">

            {/* Report Statistics */}
            <ReportStatistics
              students={students}
              debates={debates}
            />

            {/* Two Panel Layout */}
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(230px,1fr)_minmax(0,1.65fr)]">

              {/* Left Panel */}
              <ReportNavigation
                activeReport={activeReport}
                onSelect={setActiveReport}
                busy={busy}
              />

              {/* Right Panel */}
              <ReportGenerator
                report={selectedReport}
                students={students}
                debates={debates}
                selections={selections}
                onSelectionChange={handleSelectionChange}
                generating={generating}
                onGenerate={handleGenerate}
              />

            </div>

            {/* Security Notice */}
            <ReportInformation />

          </div>

        )}

      </DataState>

    </div>
  );
}
