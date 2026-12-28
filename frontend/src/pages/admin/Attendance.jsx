import { useEffect, useState } from "react";

import {
  ClipboardCheck,
  History,
  ChartPie,
  Users,
  UserCheck,
  UserX,
  Clock,
  CheckCheck,
  Save,
  LoaderCircle,
  Info,
  CircleCheck,
  AlertCircle,
  RotateCcw,
} from "lucide-react";

import toast from "react-hot-toast";

import StatCard from "../../components/admin/StatCard";

import AttendanceRow from
  "../../components/admin/AttendanceRow";

import AttendanceHistory from
  "../../components/admin/AttendanceHistory";

import StudentAttendanceReport from
  "../../components/admin/StudentAttendanceReport";

import {
  getDebates,
} from "../../services/debateService";

import {
  getDebateAttendance,
  saveAttendance,
} from "../../services/attendanceService";

const tabs = [
  {
    id: "mark",
    label: "Mark Attendance",
    icon: ClipboardCheck,
  },
  {
    id: "history",
    label: "Attendance History",
    icon: History,
  },
  {
    id: "report",
    label: "Student Report",
    icon: ChartPie,
  },
];

export default function Attendance() {
  const [activeTab, setActiveTab] = useState("mark");

  const [debates, setDebates] = useState([]);
  const [debateId, setDebateId] = useState("");
  const [debate, setDebate] = useState(null);

  const [records, setRecords] = useState({});

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [error, setError] = useState("");
  const [detailsError, setDetailsError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // ==========================================
  // FETCH ELIGIBLE DEBATES
  // ==========================================

  const fetchDebates = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getDebates();

      const eligibleDebates = (
        response.debates || []
      ).filter(
        (item) =>
          ["ongoing", "completed"].includes(
            item.status
          ) && item.teamsGenerated
      );

      setDebates(eligibleDebates);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to load debates"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDebates();
  }, []);

  // ==========================================
  // LOAD DEBATE ATTENDANCE
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    setDebate(null);
    setRecords({});
    setSaved(false);
    setDirty(false);
    setDetailsError("");

    if (!debateId) {
      setDetailsLoading(false);
      return;
    }

    const loadAttendance = async () => {
      try {
        setDetailsLoading(true);

        const response = await getDebateAttendance(
          debateId
        );

        if (cancelled) return;

        const initialRecords = {};

        response.debate.participants.forEach(
          (student) => {
            initialRecords[student._id] = "unmarked";
          }
        );

        if (response.attendance) {
          response.attendance.records.forEach(
            (record) => {
              if (record.student?._id) {
                initialRecords[record.student._id] =
                  record.status;
              }
            }
          );
        }

        setDebate(response.debate);
        setRecords(initialRecords);
        setSaved(response.isMarked);
      } catch (error) {
        if (!cancelled) {
          setDetailsError(
            error.response?.data?.message ||
              "Unable to load attendance"
          );
        }
      } finally {
        if (!cancelled) {
          setDetailsLoading(false);
        }
      }
    };

    loadAttendance();

    return () => {
      cancelled = true;
    };
  }, [debateId, reloadKey]);

  // ==========================================
  // UNSAVED CHANGES WARNING
  // ==========================================

  useEffect(() => {
    if (!dirty) return;

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload
    );

    return () =>
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload
      );
  }, [dirty]);

  // ==========================================
  // TAB CHANGE
  // ==========================================

  const handleTabChange = (tab) => {
    if (saving || tab === activeTab) return;

    if (
      dirty &&
      !window.confirm(
        "You have unsaved attendance changes. Discard them?"
      )
    ) {
      return;
    }

    if (dirty) {
      setDirty(false);
      setReloadKey((prev) => prev + 1);
    }

    setActiveTab(tab);

    if (tab === "mark") {
      fetchDebates();
      setReloadKey((prev) => prev + 1);
    }
  };

  // ==========================================
  // DEBATE SELECTION
  // ==========================================

  const handleDebateChange = (event) => {
    if (
      dirty &&
      !window.confirm(
        "Discard unsaved attendance changes?"
      )
    ) {
      return;
    }

    setDebateId(event.target.value);
  };

  // ==========================================
  // ATTENDANCE STATISTICS
  // ==========================================

  const participants = debate?.participants || [];

  const teamAIds = new Set(
    (debate?.teamA || []).map(
      (student) => student._id
    )
  );

  const teamBIds = new Set(
    (debate?.teamB || []).map(
      (student) => student._id
    )
  );

  const total = participants.length;

  const present = participants.filter(
    (student) =>
      records[student._id] === "present"
  ).length;

  const absent = participants.filter(
    (student) =>
      records[student._id] === "absent"
  ).length;

  const unmarked = total - present - absent;

  const percentage =
    total > 0 && unmarked === 0
      ? Number(((present / total) * 100).toFixed(2))
      : null;

  const canMark =
    Boolean(debate) &&
    ["ongoing", "completed"].includes(
      debate.status
    ) &&
    debate.teamsGenerated;

  const invalidTeams = participants.some(
    (student) =>
      teamAIds.has(student._id) ===
      teamBIds.has(student._id)
  );

  // ==========================================
  // MARK INDIVIDUAL ATTENDANCE
  // ==========================================

  const handleAttendanceChange = (
    studentId,
    status
  ) => {
    if (!canMark || saving) return;

    if (records[studentId] === status) return;

    setRecords((prev) => ({
      ...prev,
      [studentId]: status,
    }));

    setSaved(false);
    setDirty(true);
  };

  // ==========================================
  // MARK ALL PRESENT
  // ==========================================

  const handleMarkAllPresent = () => {
    if (!canMark || saving) return;

    const updatedRecords = {};

    participants.forEach((student) => {
      updatedRecords[student._id] = "present";
    });

    setRecords(updatedRecords);
    setSaved(false);
    setDirty(true);
  };

  // ==========================================
  // CLEAR ATTENDANCE DRAFT
  // ==========================================

  const handleClear = () => {
    if (!canMark || saving) return;

    if (
      !window.confirm(
        "Clear all attendance selections in this draft?"
      )
    ) {
      return;
    }

    const updatedRecords = {};

    participants.forEach((student) => {
      updatedRecords[student._id] = "unmarked";
    });

    setRecords(updatedRecords);
    setSaved(false);
    setDirty(true);
  };

  // ==========================================
  // SAVE ATTENDANCE
  // ==========================================

  const handleSave = async () => {
    if (
      !debateId ||
      !canMark ||
      saving ||
      invalidTeams ||
      total === 0
    ) {
      return;
    }

    if (unmarked > 0) {
      toast.error(
        "Please mark attendance for every student"
      );

      return;
    }

    try {
      setSaving(true);

      const attendanceRecords = participants.map(
        (student) => ({
          student: student._id,
          status: records[student._id],
        })
      );

      const response = await saveAttendance(
        debateId,
        attendanceRecords
      );

      setSaved(true);
      setDirty(false);

      toast.success(response.message);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to save attendance"
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="space-y-7">

      {/* Page Header */}
      <section>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Attendance Management
        </h1>

        <p className="mt-2 text-sm text-muted">
          Track, manage and review student attendance.
        </p>

      </section>

      {/* Navigation Tabs */}
      <section className="flex gap-2 overflow-x-auto rounded-2xl border border-border bg-white p-2">

        {tabs.map((tab) => {
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              disabled={saving}
              onClick={() =>
                handleTabChange(tab.id)
              }
              className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${
                activeTab === tab.id
                  ? "bg-[#f8eee7] text-primary"
                  : "text-muted hover:bg-background"
              }`}
            >
              <Icon size={18} />
              {tab.label}
            </button>
          );
        })}

      </section>

      {/* Attendance History */}
      {activeTab === "history" && (
        <AttendanceHistory />
      )}

      {/* Student Report */}
      {activeTab === "report" && (
        <StudentAttendanceReport />
      )}

      {/* Mark Attendance */}
      {activeTab === "mark" && (

        <>

          {/* Debate Selection */}
          <section className="rounded-2xl border border-border bg-white p-5 shadow-sm">

            <label
              htmlFor="attendance-debate"
              className="mb-3 block text-sm font-semibold"
            >
              Select Debate
            </label>

            {loading ? (

              <div className="flex items-center gap-3 text-sm text-muted">

                <LoaderCircle
                  size={20}
                  className="animate-spin text-primary"
                />

                Loading debates...

              </div>

            ) : error ? (

              <div>

                <p className="text-sm text-danger">
                  {error}
                </p>

                <button
                  onClick={fetchDebates}
                  className="mt-3 text-sm text-primary"
                >
                  Try Again
                </button>

              </div>

            ) : (

              <select
                id="attendance-debate"
                value={debateId}
                onChange={handleDebateChange}
                disabled={saving}
                className="w-full rounded-xl border border-border bg-white px-4 py-3.5 text-sm outline-none focus:border-primary"
              >

                <option value="">
                  Choose a debate
                </option>

                {debates.map((item) => (

                  <option
                    key={item._id}
                    value={item._id}
                  >
                    {item.topic} — {item.date} ({item.status})
                  </option>

                ))}

              </select>

            )}

            {!loading && !error && debates.length === 0 && (

              <p className="mt-3 text-sm text-muted">
                Generate teams and start a debate before
                marking attendance.
              </p>

            )}

            {debate && (

              <div className="mt-4 flex flex-wrap gap-4 border-t border-border pt-4 text-xs text-muted">

                <span>
                  Date:{" "}
                  {new Date(
                    `${debate.date}T00:00:00`
                  ).toLocaleDateString("en-IN")}
                </span>

                <span>
                  Participants: {total}
                </span>

                <span className="capitalize">
                  Status: {debate.status}
                </span>

              </div>

            )}

          </section>

          {/* Loading */}
          {detailsLoading && (

            <div className="flex min-h-64 items-center justify-center rounded-2xl border border-border bg-white">

              <LoaderCircle
                size={32}
                className="animate-spin text-primary"
              />

            </div>

          )}

          {/* Error */}
          {detailsError && (

            <div className="rounded-xl border border-red-100 bg-red-50 p-4">

              <div className="flex items-center gap-2 text-sm text-danger">

                <AlertCircle size={20} />

                {detailsError}

              </div>

              <button
                onClick={() =>
                  setReloadKey((prev) => prev + 1)
                }
                className="mt-3 text-sm font-medium text-primary"
              >
                Try Again
              </button>

            </div>

          )}

          {/* Empty State */}
          {!debateId && !loading && (

            <section className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-border bg-white p-6 text-center">

              <div className="mb-4 rounded-2xl bg-[#f8eee7] p-5 text-primary">

                <ClipboardCheck size={38} />

              </div>

              <h2 className="text-lg font-semibold">
                Ready to Mark Attendance?
              </h2>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
                Select an ongoing or completed debate
                to manage student attendance.
              </p>

            </section>

          )}

          {debate && !detailsLoading && (

            <>

              {/* Statistics */}
              <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">

                <StatCard
                  title="Participants"
                  value={total}
                  icon={Users}
                  description="Total students"
                />

                <StatCard
                  title="Present"
                  value={present}
                  icon={UserCheck}
                  description="Attending students"
                />

                <StatCard
                  title="Absent"
                  value={absent}
                  icon={UserX}
                  description="Missing students"
                />

                <StatCard
                  title="Unmarked"
                  value={unmarked}
                  icon={Clock}
                  description="Pending attendance"
                />

              </section>

              {/* Validation Notice */}
              {(!canMark || invalidTeams) && (

                <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-danger">

                  <AlertCircle size={20} />

                  Attendance cannot be marked for this
                  debate. Check its status and teams.

                </div>

              )}

              {/* Saved Notice */}
              {saved && !dirty && (

                <div className="flex items-center gap-3 rounded-xl border border-green-100 bg-green-50 p-4 text-sm text-success">

                  <CircleCheck size={20} />

                  Attendance has been saved successfully.

                </div>

              )}

              {/* Unsaved Notice */}
              {dirty && (

                <div className="flex items-center gap-3 rounded-xl border border-orange-100 bg-orange-50 p-4 text-sm text-orange-700">

                  <Info size={20} />

                  You have unsaved attendance changes.

                </div>

              )}

              {/* Student Attendance */}
              <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">

                <div className="flex flex-col justify-between gap-3 border-b border-border p-5 sm:flex-row sm:items-center">

                  <div>

                    <h2 className="font-semibold">
                      Student Attendance
                    </h2>

                    <p className="mt-1 text-xs text-muted">
                      Mark each student present or absent.
                    </p>

                  </div>

                  <div className="flex flex-wrap gap-2">

                    <button
                      onClick={handleClear}
                      disabled={
                        saving ||
                        !canMark ||
                        invalidTeams
                      }
                      className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-xs font-medium text-muted hover:bg-background disabled:opacity-50"
                    >
                      <RotateCcw size={15} />
                      Clear
                    </button>

                    <button
                      onClick={handleMarkAllPresent}
                      disabled={
                        saving ||
                        !canMark ||
                        invalidTeams
                      }
                      className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2.5 text-xs font-semibold text-success disabled:opacity-50"
                    >
                      <CheckCheck size={17} />
                      Mark All Present
                    </button>

                  </div>

                </div>

                {/* Team A */}
                <div className="bg-blue-50 px-5 py-3 text-xs font-semibold text-blue-700">
                  Team A — For the Topic
                </div>

                {participants
                  .filter((student) =>
                    teamAIds.has(student._id)
                  )
                  .map((student) => (

                    <AttendanceRow
                      key={student._id}
                      student={student}
                      team="A"
                      status={records[student._id]}
                      onChange={handleAttendanceChange}
                      disabled={
                        saving ||
                        !canMark ||
                        invalidTeams
                      }
                    />

                  ))}

                {/* Team B */}
                <div className="bg-[#f8eee7] px-5 py-3 text-xs font-semibold text-primary">
                  Team B — Against the Topic
                </div>

                {participants
                  .filter((student) =>
                    teamBIds.has(student._id)
                  )
                  .map((student) => (

                    <AttendanceRow
                      key={student._id}
                      student={student}
                      team="B"
                      status={records[student._id]}
                      onChange={handleAttendanceChange}
                      disabled={
                        saving ||
                        !canMark ||
                        invalidTeams
                      }
                    />

                  ))}

              </section>

              {/* Attendance Percentage */}
              <section className="rounded-2xl border border-border bg-white p-5">

                <div className="flex items-center justify-between">

                  <h2 className="text-sm font-semibold">
                    Attendance Percentage
                  </h2>

                  <span className="text-xl font-bold text-success">
                    {percentage === null
                      ? "—"
                      : `${percentage}%`}
                  </span>

                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-background">

                  <div
                    className="h-full rounded-full bg-success transition-all"
                    style={{
                      width: `${percentage ?? 0}%`,
                    }}
                  />

                </div>

                <p className="mt-3 text-xs text-muted">
                  {unmarked > 0
                    ? `${unmarked} students still need attendance marking.`
                    : `${present} of ${total} students present.`}
                </p>

              </section>

              {/* Save Attendance */}
              <div className="flex justify-end">

                <button
                  onClick={handleSave}
                  disabled={
                    saving ||
                    !canMark ||
                    invalidTeams ||
                    unmarked > 0 ||
                    total === 0 ||
                    (saved && !dirty)
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50 sm:w-auto"
                >

                  {saving ? (
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />
                  ) : saved && !dirty ? (
                    <CircleCheck size={18} />
                  ) : (
                    <Save size={18} />
                  )}

                  {saving
                    ? "Saving Attendance..."
                    : saved && !dirty
                    ? "Attendance Saved"
                    : "Save Attendance"}

                </button>

              </div>

            </>

          )}

        </>

      )}

    </div>
  );
}