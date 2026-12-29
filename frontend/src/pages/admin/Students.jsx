import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  Search,
  Pencil,
  KeyRound,
  Power,
  LoaderCircle,
  Inbox,
  RefreshCw,
  AlertCircle,
  Award,
  X,
} from "lucide-react";

import toast from "react-hot-toast";

import StatCard from "../../components/admin/StatCard";
import StudentModal from "../../components/admin/StudentModal";

import StudentAchievementsModal from "../../components/admin/StudentAchievementsModal";

import SharedStudentAvatar from "../../components/common/SharedStudentAvatar";

import {
  getStudents,
  updateStudentStatus,
} from "../../services/studentService";

export default function Students() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const focusId = searchParams.get("focus") || "";
  const globalQuery = searchParams.get("q") || "";

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState(globalQuery);
  const [status, setStatus] = useState("all");

  const [modal, setModal] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  // ==========================================
  // GLOBAL SEARCH PARAMETERS
  // ==========================================

  useEffect(() => {
    if (focusId || globalQuery) {
      setSearch(globalQuery);
      setStatus("all");
    }
  }, [focusId, globalQuery]);

  const clearGlobalFocus = () => {
    if (!focusId && !globalQuery) return;

    const params = new URLSearchParams(searchParams);

    params.delete("focus");
    params.delete("q");

    setSearchParams(params, { replace: true });
  };

  const clearSelection = () => {
    setSearch("");
    setStatus("all");
    clearGlobalFocus();
  };

  // ==========================================
  // FETCH STUDENTS
  // ==========================================

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getStudents();

      setStudents(response.students || []);
    } catch (error) {
      const message =
        error.response?.data?.message ||
        "Unable to load students";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  // Scroll to selected student
  useEffect(() => {
    if (!focusId || loading || error) return;

    const frame = requestAnimationFrame(() => {
      document
        .getElementById(`student-${focusId}`)
        ?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
    });

    return () => cancelAnimationFrame(frame);
  }, [focusId, loading, error, students]);

  // ==========================================
  // STATISTICS
  // ==========================================

  const activeStudents = students.filter(
    (student) => student.isActive
  ).length;

  const inactiveStudents =
    students.length - activeStudents;

  // ==========================================
  // SEARCH AND FILTERS
  // ==========================================

  const filteredStudents = students.filter(
    (student) => {
      if (focusId) {
        return String(student._id) === focusId;
      }

      const query = search.trim().toLowerCase();

      const matchesSearch =
        student.name.toLowerCase().includes(query) ||
        student.email.toLowerCase().includes(query) ||
        (student.studentId || "")
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        status === "all" ||
        (status === "active" && student.isActive) ||
        (status === "inactive" && !student.isActive);

      return matchesSearch && matchesStatus;
    }
  );

  // ==========================================
  // ACTIVATE OR DEACTIVATE
  // ==========================================

  const handleStatus = async (student) => {
    const action = student.isActive
      ? "deactivate"
      : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${student.name}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(student._id);

      const response = await updateStudentStatus(
        student._id,
        !student.isActive
      );

      toast.success(response.message);

      await fetchStudents();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to update status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-7">

      {/* Page Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Manage Students
          </h1>

          <p className="mt-2 text-sm text-muted">
            Manage student accounts and participation.
          </p>

        </div>

        <button
          onClick={() => setModal({ mode: "add" })}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          <UserPlus size={18} />
          Add Student
        </button>

      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <StatCard
          title="Total Students"
          value={loading || error ? "—" : students.length}
          icon={Users}
          description="All registered students"
        />

        <StatCard
          title="Active Students"
          value={loading || error ? "—" : activeStudents}
          icon={UserCheck}
          description="Currently active accounts"
        />

        <StatCard
          title="Inactive Students"
          value={loading || error ? "—" : inactiveStudents}
          icon={UserX}
          description="Deactivated accounts"
        />

      </section>

      {/* Students Table */}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">

        {/* Search and Filters */}
        <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center">

          <div className="relative flex-1">

            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
            />

            <input
              type="search"
              aria-label="Search students"
              placeholder="Search name, email or student ID..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                clearGlobalFocus();
              }}
              className="w-full rounded-xl border border-border bg-surface py-3 pl-11 pr-4 text-sm outline-none focus:border-primary"
            />

          </div>

          <select
            aria-label="Filter by account status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              clearGlobalFocus();
            }}
            className="rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button
            onClick={fetchStudents}
            disabled={loading}
            aria-label="Refresh students"
            className="flex items-center justify-center rounded-xl border border-border p-3 text-muted hover:bg-background"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
          </button>

        </div>

        {/* Global Search Selection */}
        {focusId && (

          <div className="flex items-center justify-between gap-3 border-b border-border bg-primary/10 px-5 py-3">

            <p className="text-xs font-semibold text-primary">
              Showing selected search result
            </p>

            <button
              type="button"
              onClick={clearSelection}
              className="flex items-center gap-1.5 text-xs font-semibold text-primary"
            >
              <X size={16} />
              Clear selection
            </button>

          </div>

        )}

        {/* Loading State */}
        {loading ? (

          <div className="flex min-h-72 flex-col items-center justify-center gap-3">

            <LoaderCircle
              size={32}
              className="animate-spin text-primary"
            />

            <p className="text-sm text-muted">
              Loading students...
            </p>

          </div>

        ) : error ? (

          /* Error State */
          <div className="flex min-h-72 flex-col items-center justify-center gap-4 p-6 text-center">

            <AlertCircle
              size={36}
              className="text-danger"
            />

            <p className="text-sm text-danger">
              {error}
            </p>

            <button
              onClick={fetchStudents}
              className="rounded-xl bg-primary px-5 py-3 text-sm text-white"
            >
              Try Again
            </button>

          </div>

        ) : filteredStudents.length === 0 ? (

          /* Empty State */
          <div className="flex min-h-72 flex-col items-center justify-center p-6 text-center">

            <div className="mb-4 rounded-2xl bg-background p-5">
              <Inbox size={35} className="text-muted" />
            </div>

            <h3 className="font-semibold">
              No students found
            </h3>

            <p className="mt-2 text-sm text-muted">
              {students.length === 0
                ? "Add your first student to get started."
                : "Try changing your search or filters."}
            </p>

            {students.length === 0 && (

              <button
                onClick={() => setModal({ mode: "add" })}
                className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white"
              >
                Add Student
              </button>

            )}

          </div>

        ) : (

          /* Student Table */
          <div className="overflow-x-auto">

            <table className="w-full min-w-[950px] text-left">

              <thead className="border-b border-border bg-background">

                <tr className="text-xs font-semibold uppercase tracking-wide text-muted">

                  <th className="px-6 py-4">Student</th>
                  <th className="px-6 py-4">Student ID</th>
                  <th className="px-6 py-4">Joined On</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Actions</th>

                </tr>

              </thead>

              <tbody className="divide-y divide-border">

                {filteredStudents.map((student) => (

                  <tr
                    key={student._id}
                    id={`student-${student._id}`}
                    className={`transition ${
                      String(student._id) === focusId
                        ? "bg-primary/10"
                        : "hover:bg-background/60"
                    }`}
                  >

                    {/* Student Details */}
                    <td className="px-6 py-5">

                      <div className="flex items-center gap-3">

                        <SharedStudentAvatar
                          studentId={student._id}
                          name={student.name}
                          className="h-10 w-10 shrink-0"
                        />

                        <div>

                          <p className="text-sm font-semibold">
                            {student.name}
                          </p>

                          <p className="mt-1 text-xs text-muted">
                            {student.email}
                          </p>

                        </div>

                      </div>

                    </td>

                    {/* Student ID */}
                    <td className="px-6 py-5">

                      <span className="rounded-md bg-background px-2.5 py-1.5 font-mono text-xs">
                        {student.studentId || "—"}
                      </span>

                    </td>

                    {/* Joining Date */}
                    <td className="px-6 py-5 text-sm text-muted">

                      {new Date(
                        student.createdAt
                      ).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}

                    </td>

                    {/* Status */}
                    <td className="px-6 py-5">

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                          student.isActive
                            ? "bg-success/10 text-success"
                            : "bg-background text-muted"
                        }`}
                      >

                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            student.isActive
                              ? "bg-success"
                              : "bg-muted"
                          }`}
                        />

                        {student.isActive
                          ? "Active"
                          : "Inactive"}

                      </span>

                    </td>

                    {/* Actions */}
                    <td className="px-6 py-5">

                      <div className="flex items-center gap-2">

                        {/* View Achievements */}
                        <button
                          type="button"
                          title="View achievements"
                          aria-label={`View achievements of ${student.name}`}
                          onClick={() =>
                            setModal({
                              mode: "achievements",
                              student,
                            })
                          }
                          className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-primary/20 bg-primary/10 px-3 py-2.5 text-xs font-semibold text-primary transition hover:border-primary"
                        >

                          <Award size={16} />

                          Achievements

                        </button>

                        {/* Edit Student */}
                        <button
                          type="button"
                          title="Edit student"
                          aria-label={`Edit ${student.name}`}
                          onClick={() =>
                            setModal({
                              mode: "edit",
                              student,
                            })
                          }
                          className="rounded-lg border border-border p-2.5 text-muted hover:border-primary hover:text-primary"
                        >
                          <Pencil size={16} />
                        </button>

                        {/* Reset Password */}
                        <button
                          type="button"
                          title="Reset password"
                          aria-label={`Reset password for ${student.name}`}
                          onClick={() =>
                            setModal({
                              mode: "password",
                              student,
                            })
                          }
                          className="rounded-lg border border-border p-2.5 text-muted hover:border-primary hover:text-primary"
                        >
                          <KeyRound size={16} />
                        </button>

                        {/* Activate or Deactivate */}
                        <button
                          type="button"
                          disabled={updatingId !== null}
                          title={
                            student.isActive
                              ? "Deactivate student"
                              : "Activate student"
                          }
                          aria-label={`${
                            student.isActive
                              ? "Deactivate"
                              : "Activate"
                          } ${student.name}`}
                          onClick={() => handleStatus(student)}
                          className={`rounded-lg border border-border p-2.5 disabled:opacity-50 ${
                            student.isActive
                              ? "text-danger hover:bg-danger/10"
                              : "text-success hover:bg-success/10"
                          }`}
                        >

                          {updatingId === student._id ? (

                            <LoaderCircle
                              size={16}
                              className="animate-spin"
                            />

                          ) : (

                            <Power size={16} />

                          )}

                        </button>

                      </div>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

        {/* Table Footer */}
        {!loading && !error && (

          <div className="border-t border-border px-6 py-4 text-xs text-muted">
            Showing {filteredStudents.length} of{" "}
            {students.length} students
          </div>

        )}

      </section>

      {/* Student Achievements Modal */}
      {modal?.mode === "achievements" && (

        <StudentAchievementsModal
          key={modal.student._id}
          student={modal.student}
          onClose={() => setModal(null)}
        />

      )}

      {/* Student Add/Edit/Password Modal */}
      {modal && modal.mode !== "achievements" && (

        <StudentModal
          mode={modal.mode}
          student={modal.student}
          onClose={() => setModal(null)}
          onSuccess={fetchStudents}
        />

      )}

    </div>
  );
}