
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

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
  CalendarDays,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import AttendanceRow from
  "../../components/admin/AttendanceRow";

import AttendanceHistory from
  "../../components/admin/AttendanceHistory";

import StudentAttendanceReport from
  "../../components/admin/StudentAttendanceReport";

import {
  formatDate,
} from "../../components/student/PortalUI";

import {
  getDebates,
} from "../../services/debateService";

import {
  getDebateAttendance,
  saveAttendance,
} from "../../services/attendanceService";

// ==========================================
// ATTENDANCE TABS
// ==========================================

const tabs = [
  {
    id: "mark",
    label: "Mark Attendance",
    icon: ClipboardCheck,
  },
  {
    id: "history",
    label: "History",
    icon: History,
  },
  {
    id: "report",
    label: "Student Report",
    icon: ChartPie,
  },
];

const getId = (value) =>
  typeof value === "object" && value !== null
    ? String(value._id ?? "")
    : String(value ?? "");

// ==========================================
// COMPACT STAT CARD
// ==========================================

function AttendanceStat({
  title,
  value,
  icon: Icon,
  color = "text-primary",
  background = "bg-primary-soft",
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface p-3 sm:p-4">

      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${background} ${color}`}
      >

        <Icon size={19} />

      </div>

      <div className="min-w-0">

        <p className="text-[11px] text-muted sm:text-xs">
          {title}
        </p>

        <p className="mt-0.5 text-xl font-bold text-heading sm:text-2xl">
          {value}
        </p>

      </div>

    </div>
  );
}

// ==========================================
// TEAM ATTENDANCE SECTION
// ==========================================

function TeamSection({
  title,
  team,
  students,
  records,
  onChange,
  disabled,
}) {
  const marked = students.filter(
    (student) =>
      ["present", "absent"].includes(
        records[student._id]
      )
  ).length;

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border">

      <div className="flex items-center justify-between gap-2 border-b border-border bg-background px-3 py-2.5">

        <h3 className="text-xs font-semibold text-heading sm:text-sm">
          {title}
        </h3>

        <span className="shrink-0 text-xs text-muted">
          {marked}/{students.length} marked
        </span>

      </div>

      {students.length > 0 ? (

        <div className="xl:max-h-80 xl:overflow-y-auto">

          {students.map((student) => (

            <AttendanceRow
              key={student._id}
              student={student}
              team={team}
              showTeam={false}
              status={records[student._id]}
              onChange={onChange}
              disabled={disabled}
            />

          ))}

        </div>

      ) : (

        <p className="px-3 py-6 text-center text-xs text-muted">
          No students assigned.
        </p>

      )}

    </section>
  );
}

// ==========================================
// MAIN ATTENDANCE PAGE
// ==========================================

export default function Attendance() {
  const [activeTab, setActiveTab] =
    useState("mark");

  const [debates, setDebates] = useState([]);

  const [debateId, setDebateId] = useState("");

  const [debate, setDebate] = useState(null);

  const [records, setRecords] = useState({});

  const [loading, setLoading] = useState(true);

  const [detailsLoading, setDetailsLoading] =
    useState(false);

  const [saving, setSaving] = useState(false);

  const [saved, setSaved] = useState(false);

  const [dirty, setDirty] = useState(false);

  const [error, setError] = useState("");

  const [detailsError, setDetailsError] =
    useState("");

  const [reloadKey, setReloadKey] =
    useState(0);

  const savingRef = useRef(false);

  const debatesRequestRef = useRef(0);

  // ==========================================
  // FETCH ELIGIBLE DEBATES
  // ==========================================

  const fetchDebates = useCallback(async () => {
    const requestId =
      ++debatesRequestRef.current;

    try {

      setLoading(true);
      setError("");

      const response = await getDebates();

      if (
        requestId !== debatesRequestRef.current
      ) {
        return;
      }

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

      if (
        requestId === debatesRequestRef.current
      ) {
        setError(
          error.response?.data?.message ||
            "Unable to load debates"
        );
      }

    } finally {

      if (
        requestId === debatesRequestRef.current
      ) {
        setLoading(false);
      }

    }
  }, []);

  useEffect(() => {
    fetchDebates();

    return () => {
      debatesRequestRef.current += 1;
    };

  }, [fetchDebates]);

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

        const response =
          await getDebateAttendance(debateId);

        if (cancelled) return;

        const initialRecords = {};

        const participants =
          response.debate.participants || [];

        participants.forEach((student) => {

          initialRecords[student._id] =
            "unmarked";

        });

        if (response.attendance) {

          (
            response.attendance.records || []
          ).forEach((record) => {

            const studentId =
              getId(record.student);

            if (
              studentId &&
              Object.hasOwn(
                initialRecords,
                studentId
              ) &&
              ["present", "absent"].includes(
                record.status
              )
            ) {
              initialRecords[studentId] =
                record.status;
            }

          });

        }

        setDebate(response.debate);

        setRecords(initialRecords);

        setSaved(Boolean(response.isMarked));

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
    if (savingRef.current || tab === activeTab) {
      return;
    }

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

      setReloadKey((previous) => previous + 1);

    }

    setActiveTab(tab);

    if (tab === "mark") {

      fetchDebates();

      setReloadKey((previous) => previous + 1);

    }
  };

  // ==========================================
  // DEBATE SELECTION
  // ==========================================

  const handleDebateChange = (event) => {
    if (savingRef.current) return;

    const value = event.target.value;

    if (value === debateId) return;

    if (
      dirty &&
      !window.confirm(
        "Discard unsaved attendance changes?"
      )
    ) {
      return;
    }

    setDebate(null);
    setRecords({});
    setSaved(false);
    setDirty(false);
    setDetailsError("");
    setDetailsLoading(Boolean(value));

    setDebateId(value);
  };

  // ==========================================
  // ATTENDANCE STATISTICS
  // ==========================================

  const participants =
    debate?.participants || [];

  const teamAIds = new Set(
    (debate?.teamA || []).map(getId)
  );

  const teamBIds = new Set(
    (debate?.teamB || []).map(getId)
  );

  const teamAStudents = participants.filter(
    (student) =>
      teamAIds.has(getId(student)) &&
      !teamBIds.has(getId(student))
  );

  const teamBStudents = participants.filter(
    (student) =>
      teamBIds.has(getId(student)) &&
      !teamAIds.has(getId(student))
  );

  const invalidStudents = participants.filter(
    (student) =>
      teamAIds.has(getId(student)) ===
      teamBIds.has(getId(student))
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

  const marked = present + absent;

  const percentage =
    total > 0 && unmarked === 0
      ? Number(
          ((present / total) * 100).toFixed(2)
        )
      : null;

  const canMark =
    Boolean(debate) &&
    ["ongoing", "completed"].includes(
      debate.status
    ) &&
    debate.teamsGenerated;

  const invalidTeams =
    invalidStudents.length > 0;

  const canEdit =
    canMark &&
    !invalidTeams &&
    !saving &&
    !detailsLoading;

  // ==========================================
  // MARK INDIVIDUAL ATTENDANCE
  // ==========================================

  const handleAttendanceChange = (
    studentId,
    status
  ) => {
    if (
      !canEdit ||
      savingRef.current ||
      !["present", "absent"].includes(status)
    ) {
      return;
    }

    if (records[studentId] === status) {
      return;
    }

    setRecords((previous) => ({
      ...previous,
      [studentId]: status,
    }));

    setSaved(false);
    setDirty(true);
  };

  // ==========================================
  // MARK ALL PRESENT
  // ==========================================

  const handleMarkAllPresent = () => {
    if (
      !canEdit ||
      savingRef.current ||
      total === 0 ||
      present === total
    ) {
      return;
    }

    const updatedRecords =
      Object.fromEntries(
        participants.map((student) => [
          student._id,
          "present",
        ])
      );

    setRecords(updatedRecords);

    setSaved(false);
    setDirty(true);
  };

  // ==========================================
  // CLEAR ATTENDANCE DRAFT
  // ==========================================

  const handleClear = () => {
    if (
      !canEdit ||
      savingRef.current ||
      marked === 0
    ) {
      return;
    }

    if (
      !window.confirm(
        "Clear all attendance selections in this draft?"
      )
    ) {
      return;
    }

    const updatedRecords =
      Object.fromEntries(
        participants.map((student) => [
          student._id,
          "unmarked",
        ])
      );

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
      !canEdit ||
      savingRef.current ||
      total === 0 ||
      (saved && !dirty)
    ) {
      return;
    }

    if (unmarked > 0) {

      toast.error(
        "Please mark attendance for every student"
      );

      return;

    }

    savingRef.current = true;

    try {

      setSaving(true);

      const attendanceRecords =
        participants.map((student) => ({
          student: student._id,
          status: records[student._id],
        }));

      const response = await saveAttendance(
        debateId,
        attendanceRecords
      );

      setSaved(true);

      setDirty(false);

      toast.success(
        response.message ||
          "Attendance saved successfully"
      );

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
          "Unable to save attendance"
      );

    } finally {

      savingRef.current = false;

      setSaving(false);

    }
  };

  // ==========================================
  // REFRESH ATTENDANCE
  // ==========================================

  const handleRefresh = () => {
    if (savingRef.current) return;

    if (
      dirty &&
      !window.confirm(
        "Discard unsaved changes and refresh attendance?"
      )
    ) {
      return;
    }

    fetchDebates();

    setDirty(false);

    setReloadKey((previous) => previous + 1);
  };

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="w-full min-w-0 space-y-4">

      {/* Compact Page Header */}
      <header className="flex items-center justify-between gap-3">

        <div className="min-w-0">

          <h1 className="text-xl font-bold tracking-tight text-heading sm:text-2xl">
            Attendance Management
          </h1>

          <p className="mt-1 text-xs text-muted sm:text-sm">
            Mark, manage and review student attendance.
          </p>

        </div>

        {activeTab === "mark" && (

          <button
            type="button"
            onClick={handleRefresh}
            disabled={
              saving ||
              loading ||
              detailsLoading
            }
            aria-label="Refresh attendance"
            title="Refresh attendance"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted transition hover:border-primary hover:text-primary disabled:opacity-50"
          >

            <RefreshCw
              size={18}
              className={
                loading || detailsLoading
                  ? "animate-spin"
                  : ""
              }
            />

          </button>

        )}

      </header>

      {/* Navigation Tabs */}
      <nav
        aria-label="Attendance sections"
        className="flex gap-1 rounded-xl border border-border bg-surface p-1.5"
      >

        {tabs.map(({ id, label, icon: Icon }) => (

          <button
            key={id}
            type="button"
            disabled={saving}
            aria-pressed={activeTab === id}
            onClick={() => handleTabChange(id)}
            className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-[11px] font-medium transition disabled:opacity-50 sm:gap-2 sm:text-sm ${
              activeTab === id
                ? "bg-primary-soft text-primary"
                : "text-muted hover:bg-background hover:text-heading"
            }`}
          >

            <Icon
              size={16}
              className="shrink-0"
            />

            {label}

          </button>

        ))}

      </nav>

      {/* Attendance History */}
      {activeTab === "history" && (
        <AttendanceHistory />
      )}

      {/* Student Report */}
      {activeTab === "report" && (
        <StudentAttendanceReport />
      )}

      {/* Mark Attendance Tab */}
      {activeTab === "mark" && (

        <>

          {/* Debate Selector */}
          <section className="rounded-2xl border border-border bg-surface p-4">

            <label
              htmlFor="attendance-debate"
              className="mb-2 block text-xs font-semibold text-heading sm:text-sm"
            >
              Select Debate
            </label>

            {loading ? (

              <div className="flex items-center gap-2 py-2 text-sm text-muted">

                <LoaderCircle
                  size={17}
                  className="animate-spin text-primary"
                />

                Loading debates...

              </div>

            ) : error ? (

              <div role="alert">

                <p className="text-sm text-danger">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={fetchDebates}
                  className="mt-2 text-xs font-semibold text-primary"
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
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-heading outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
              >

                <option value="">
                  Choose a debate
                </option>

                {debates.map((item) => (

                  <option
                    key={item._id}
                    value={item._id}
                  >
                    {item.topic}
                    {" — "}
                    {formatDate(item.date)}
                    {" ("}
                    {item.status}
                    {")"}
                  </option>

                ))}

              </select>

            )}

            {!loading &&
              !error &&
              debates.length === 0 && (

                <p className="mt-2 text-xs text-muted">
                  Generate teams and start a debate
                  before marking attendance.
                </p>

              )}

            {debate && (

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">

                <span className="flex items-center gap-1.5">

                  <CalendarDays size={14} />

                  {formatDate(debate.date)}

                </span>

                <span className="flex items-center gap-1.5">

                  <Users size={14} />

                  {total} participants

                </span>

                <span className="rounded-md bg-primary-soft px-2 py-1 font-medium capitalize text-primary">

                  {debate.status}

                </span>

              </div>

            )}

          </section>

          {/* Loading State */}
          {detailsLoading && (

            <div
              role="status"
              className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-surface"
            >

              <LoaderCircle
                size={27}
                className="animate-spin text-primary"
              />

              <p className="text-xs text-muted">
                Loading attendance...
              </p>

            </div>

          )}

          {/* Error State */}
          {detailsError && (

            <div
              role="alert"
              className="rounded-xl border border-danger/20 bg-danger/10 p-3"
            >

              <div className="flex items-center gap-2 text-sm text-heading">

                <AlertCircle
                  size={18}
                  className="shrink-0 text-danger"
                />

                {detailsError}

              </div>

              <button
                type="button"
                onClick={() =>
                  setReloadKey(
                    (previous) => previous + 1
                  )
                }
                className="mt-2 text-xs font-semibold text-primary"
              >
                Try Again
              </button>

            </div>

          )}

          {/* Empty State */}
          {!debateId && !loading && !error && (

            <section className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-surface p-5 text-center">

              <div className="rounded-xl bg-primary-soft p-3 text-primary">

                <ClipboardCheck size={27} />

              </div>

              <h2 className="text-sm font-semibold text-heading">
                Select a Debate
              </h2>

              <p className="max-w-sm text-xs leading-relaxed text-muted">
                Choose an ongoing or completed debate
                to mark attendance.
              </p>

            </section>

          )}

          {debate && !detailsLoading && (

            <>

              {/* Compact Statistics */}
              <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">

                <AttendanceStat
                  title="Participants"
                  value={total}
                  icon={Users}
                />

                <AttendanceStat
                  title="Present"
                  value={present}
                  icon={UserCheck}
                  color="text-success"
                  background="bg-success/10"
                />

                <AttendanceStat
                  title="Absent"
                  value={absent}
                  icon={UserX}
                  color="text-danger"
                  background="bg-danger/10"
                />

                <AttendanceStat
                  title="Unmarked"
                  value={unmarked}
                  icon={Clock}
                />

              </section>

              {/* Validation Notice */}
              {(!canMark || invalidTeams) && (

                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-danger/20 bg-danger/10 p-3 text-xs text-heading sm:text-sm"
                >

                  <AlertCircle
                    size={18}
                    className="shrink-0 text-danger"
                  />

                  Attendance cannot be marked for this
                  debate. Check its status and teams.

                </div>

              )}

              {/* Main Attendance Card */}
              <section className="overflow-hidden rounded-2xl border border-border bg-surface">

                {/* Compact Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3 sm:p-4">

                  <div>

                    <h2 className="text-sm font-semibold text-heading sm:text-base">
                      Student Attendance
                    </h2>

                    <p className="mt-1 text-xs text-muted">

                      {marked} of {total} marked

                    </p>

                  </div>

                  <div className="flex flex-wrap items-center gap-2">

                    <button
                      type="button"
                      onClick={handleClear}
                      disabled={
                        !canEdit ||
                        marked === 0
                      }
                      className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted transition hover:bg-background disabled:opacity-50"
                    >

                      <RotateCcw size={14} />

                      Clear

                    </button>

                    <button
                      type="button"
                      onClick={handleMarkAllPresent}
                      disabled={
                        !canEdit ||
                        total === 0 ||
                        present === total
                      }
                      className="flex items-center gap-1.5 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs font-semibold text-heading transition hover:bg-success/20 disabled:opacity-50"
                    >

                      <CheckCheck
                        size={16}
                        className="text-success"
                      />

                      Mark All Present

                    </button>

                  </div>

                </div>

                {/* Team A and Team B */}
                <div className="grid items-start gap-3 p-3 sm:p-4 xl:grid-cols-2">

                  <TeamSection
                    title="Team A — For"
                    team="A"
                    students={teamAStudents}
                    records={records}
                    onChange={handleAttendanceChange}
                    disabled={!canEdit}
                  />

                  <TeamSection
                    title="Team B — Against"
                    team="B"
                    students={teamBStudents}
                    records={records}
                    onChange={handleAttendanceChange}
                    disabled={!canEdit}
                  />

                  {invalidTeams && (

                    <div className="xl:col-span-2">

                      <TeamSection
                        title="Invalid Team Assignment"
                        students={invalidStudents}
                        records={records}
                        onChange={handleAttendanceChange}
                        disabled
                      />

                    </div>

                  )}

                </div>

                {/* Attendance Progress */}
                <div className="border-t border-border px-4 py-3">

                  <div className="flex items-center justify-between gap-3">

                    <p className="text-xs font-medium text-muted">
                      Attendance Percentage
                    </p>

                    <p className="text-base font-bold text-heading">

                      {percentage === null
                        ? "—"
                        : `${percentage}%`}

                    </p>

                  </div>

                  <div
                    role="img"
                    aria-label={`${present} present, ${absent} absent and ${unmarked} unmarked`}
                    className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-border"
                  >

                    <div
                      className="bg-success transition-all"
                      style={{
                        width: `${
                          total
                            ? (present / total) * 100
                            : 0
                        }%`,
                      }}
                    />

                    <div
                      className="bg-danger transition-all"
                      style={{
                        width: `${
                          total
                            ? (absent / total) * 100
                            : 0
                        }%`,
                      }}
                    />

                  </div>

                </div>

                {/* Save Attendance Footer */}
                <div className="flex flex-col justify-between gap-3 border-t border-border bg-background/60 p-3 sm:flex-row sm:items-center sm:p-4">

                  <div
                    role="status"
                    className="flex items-center gap-2 text-xs text-muted"
                  >

                    {saved && !dirty ? (

                      <>

                        <CircleCheck
                          size={17}
                          className="shrink-0 text-success"
                        />

                        Attendance saved successfully.

                      </>

                    ) : dirty ? (

                      <>

                        <Info
                          size={17}
                          className="shrink-0 text-primary"
                        />

                        Unsaved changes
                        {unmarked > 0 &&
                          ` · ${unmarked} remaining`}

                      </>

                    ) : (

                      <>

                        <ClipboardCheck
                          size={17}
                          className="shrink-0 text-primary"
                        />

                        {unmarked > 0
                          ? `${unmarked} students remaining`
                          : `${marked} students marked`}

                      </>

                    )}

                  </div>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={
                      !canEdit ||
                      unmarked > 0 ||
                      total === 0 ||
                      (saved && !dirty)
                    }
                    className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >

                    {saving ? (

                      <LoaderCircle
                        size={17}
                        className="animate-spin"
                      />

                    ) : saved && !dirty ? (

                      <CircleCheck size={17} />

                    ) : (

                      <Save size={17} />

                    )}

                    {saving
                      ? "Saving..."
                      : saved && !dirty
                        ? "Attendance Saved"
                        : "Save Attendance"}

                  </button>

                </div>

              </section>

            </>

          )}

        </>

      )}

    </div>
  );
}
