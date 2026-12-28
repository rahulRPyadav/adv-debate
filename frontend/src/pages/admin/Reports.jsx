import { useState } from "react";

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
} from "lucide-react";

import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";
import useStudentData from "../../hooks/useStudentData";

import {
  Card,
  DataState,
  PageHeader,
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

// ==========================================
// REPORT CARD
// ==========================================

function ReportCard({
  report,
  students,
  debates,
  generating,
  onGenerate,
}) {
  const [studentId, setStudentId] = useState("");
  const [debateId, setDebateId] = useState("");
  const [month, setMonth] = useState(getCurrentMonth);

  const Icon = report.icon;

  const isGenerating = generating === report.id;
  const busy = Boolean(generating);

  const selectedValue =
    report.selection === "student"
      ? studentId
      : report.selection === "debate"
      ? debateId
      : report.selection === "month"
      ? month
      : "";

  const selectionMissing =
    report.selection && !selectedValue;

  return (
    <Card className="flex h-full flex-col">

      <div className="flex items-start justify-between">

        <div className="rounded-2xl bg-[#f8eee7] p-3.5 text-primary">
          <Icon size={26} />
        </div>

        <span className="flex items-center gap-1.5 rounded-lg bg-background px-3 py-1.5 text-xs font-medium text-muted">
          <FileText size={14} />
          PDF
        </span>

      </div>

      <h2 className="mt-5 text-lg font-semibold">
        {report.title}
      </h2>

      <p className="mt-2 text-sm leading-relaxed text-muted">
        {report.description}
      </p>

      <div className="mt-5 flex-1">

        {/* STUDENT SELECTION */}

        {report.selection === "student" && (
          <div>

            <label
              htmlFor="report-student"
              className="mb-2 block text-xs font-medium text-muted"
            >
              Select Student
            </label>

            <select
              id="report-student"
              value={studentId}
              disabled={busy}
              onChange={(event) =>
                setStudentId(event.target.value)
              }
              className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary"
            >
              <option value="">
                Choose a student
              </option>

              {students.map((student) => (
                <option
                  key={student._id}
                  value={student._id}
                >
                  {student.name} ({student.studentId})
                </option>
              ))}
            </select>

          </div>
        )}

        {/* DEBATE SELECTION */}

        {report.selection === "debate" && (
          <div>

            <label
              htmlFor="report-debate"
              className="mb-2 block text-xs font-medium text-muted"
            >
              Select Debate
            </label>

            <select
              id="report-debate"
              value={debateId}
              disabled={busy}
              onChange={(event) =>
                setDebateId(event.target.value)
              }
              className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary"
            >
              <option value="">
                Choose a debate
              </option>

              {debates.map((debate) => (
                <option
                  key={debate._id}
                  value={debate._id}
                >
                  {debate.topic} - {debate.date}
                </option>
              ))}

            </select>

          </div>
        )}

        {/* MONTH SELECTION */}

        {report.selection === "month" && (
          <div>

            <label
              htmlFor="report-month"
              className="mb-2 block text-xs font-medium text-muted"
            >
              Select Month
            </label>

            <input
              id="report-month"
              type="month"
              value={month}
              disabled={busy}
              onChange={(event) =>
                setMonth(event.target.value)
              }
              className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-primary"
            />

          </div>
        )}

        {!report.selection && (
          <div className="flex items-center gap-2 rounded-xl bg-background p-3 text-xs text-muted">
            <Info size={16} />
            Includes all available valid records.
          </div>
        )}

      </div>

      {/* DOWNLOAD BUTTON */}

      <button
        onClick={() =>
          onGenerate(report.id, selectedValue)
        }
        disabled={busy || selectionMissing}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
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

    </Card>
  );
}

// ==========================================
// REPORTS PAGE
// ==========================================

export default function Reports() {
  const { user } = useAuth();

  const state = useStudentData(getReportOptions);

  const [generating, setGenerating] = useState(null);

  const students = state.data?.students || [];
  const debates = state.data?.debates || [];

  // ==========================================
  // GENERATE REPORT
  // ==========================================

  const handleGenerate = async (type, value) => {
    if (generating) return;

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

      // Dynamic PDF import
      // PDF library loads only when needed

      const { generatePDF } = await import(
        "../../utils/pdfGenerator"
      );

      generatePDF(report, user?.name);

      toast.success("PDF generated successfully");

    } catch (error) {
      console.error("Report generation:", error);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to generate report"
      );

    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="space-y-6">

      <PageHeader
        title="Reports Center"
        description="Generate and download professional debate management reports."
        onRefresh={
          generating ? undefined : state.refresh
        }
      />

      {/* INFORMATION */}

      <div className="flex items-start gap-3 rounded-2xl border border-[#e6c3af] bg-[#f8eee7] p-4">

        <ShieldCheck
          size={23}
          className="shrink-0 text-primary"
        />

        <div>

          <h3 className="text-sm font-semibold text-primary">
            Official Internal Reports
          </h3>

          <p className="mt-1 text-xs leading-relaxed text-muted">
            Reports are generated using current database
            records. Evaluation reports may include
            unpublished evaluations. Handle downloaded
            student information securely.
          </p>

        </div>

      </div>

      <DataState {...state}>

        {/* STATISTICS */}

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">

          {[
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
          ].map(({ title, value, icon: Icon }) => (
            <Card key={title}>

              <Icon
                size={23}
                className="text-primary"
              />

              <p className="mt-3 text-xs text-muted">
                {title}
              </p>

              <p className="mt-1 text-2xl font-bold">
                {value}
              </p>

            </Card>
          ))}

        </section>

        {/* REPORT CARDS */}

        <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">

          {reportTypes.map((report) => (
            <ReportCard
              key={report.id}
              report={report}
              students={students}
              debates={debates}
              generating={generating}
              onGenerate={handleGenerate}
            />
          ))}

        </section>

        {/* PDF INFORMATION */}

        <Card>

          <h2 className="font-semibold">
            Report Information
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            {[
              ["File Format", "PDF Document"],
              ["Page Size", "A4 Portrait"],
              ["Data Source", "MongoDB Atlas"],
              ["Access Level", "Administrator"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl bg-background p-3"
              >

                <p className="text-xs text-muted">
                  {label}
                </p>

                <p className="mt-1 text-sm font-semibold">
                  {value}
                </p>

              </div>
            ))}

          </div>

        </Card>

      </DataState>

      <footer className="border-t border-border py-5 text-center text-xs text-muted">
        RP DebateHub — Reports & Documentation
      </footer>

    </div>
  );
}