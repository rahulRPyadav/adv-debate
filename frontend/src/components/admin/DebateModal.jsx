import { useEffect, useState } from "react";

import {
  X,
  MessagesSquare,
  LoaderCircle,
  Search,
} from "lucide-react";

import toast from "react-hot-toast";
import useAuth from "../../hooks/useAuth";

import {
  createDebate,
  updateDebate,
} from "../../services/debateService";

import { getStudents } from "../../services/studentService";

const getLocalDate = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function DebateModal({
  debate,
  onClose,
  onSuccess,
}) {
  const isEdit = Boolean(debate);
  const { user } = useAuth();

  const [form, setForm] = useState({
    topic: debate?.topic || "",
    description: debate?.description || "",
    date: debate?.date || getLocalDate(),
    time: debate?.time || "12:00",
    duration: debate?.duration ?? user?.adminPreferences?.defaultDebateDuration ?? 30,
    participants:
      debate?.participants?.map((student) =>
        typeof student === "string"
          ? student
          : student._id
      ) || [],
  });

  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [studentsError, setStudentsError] = useState("");

  const fetchStudents = async () => {
    try {
      setStudentsLoading(true);
      setStudentsError("");

      const response = await getStudents();

      setStudents(response.students || []);
    } catch {
      setStudentsError("Unable to load students");
    } finally {
      setStudentsLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () =>
      document.removeEventListener("keydown", handleEscape);
  }, [loading, onClose]);

  const activeStudents = students.filter(
    (student) => student.isActive
  );

  const visibleStudents = students.filter(
    (student) =>
      student.isActive ||
      form.participants.includes(student._id)
  );

  const filteredStudents = visibleStudents.filter(
    (student) =>
      `${student.name} ${student.email} ${student.studentId || ""}`
        .toLowerCase()
        .includes(search.trim().toLowerCase())
  );

  const allSelected =
    activeStudents.length > 0 &&
    activeStudents.every((student) =>
      form.participants.includes(student._id)
    );

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const toggleStudent = (id) => {
    setForm((prev) => ({
      ...prev,
      participants: prev.participants.includes(id)
        ? prev.participants.filter((item) => item !== id)
        : [...prev.participants, id],
    }));
  };

  const toggleAll = () => {
    setForm((prev) => ({
      ...prev,
      participants: allSelected
        ? []
        : activeStudents.map((student) => student._id),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading || studentsLoading || studentsError) return;

    if (!form.topic.trim()) {
      toast.error("Please enter a debate topic");
      return;
    }

    const activeIds = new Set(
      activeStudents.map((student) => student._id)
    );

    if (
      form.participants.some((id) => !activeIds.has(id))
    ) {
      toast.error("Please remove unavailable participants");
      return;
    }

    try {
      setLoading(true);

      const data = {
        ...form,
        topic: form.topic.trim(),
        duration: Number(form.duration),
      };

      const response = isEdit
        ? await updateDebate(debate._id, data)
        : await createDebate(data);

      toast.success(response.message);

      onSuccess();
      onClose();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to save debate"
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={() => !loading && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="debate-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-xl"
      >

        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-white p-6">

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f8eee7] text-primary">
              <MessagesSquare size={24} />
            </div>

            <div>
              <h2
                id="debate-modal-title"
                className="text-xl font-bold"
              >
                {isEdit ? "Edit Debate" : "Create Debate"}
              </h2>

              <p className="mt-1 text-xs text-muted">
                {isEdit
                  ? "Update debate information"
                  : "Schedule a new daily debate"}
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close modal"
            className="rounded-lg p-2 text-muted hover:bg-background"
          >
            <X size={22} />
          </button>

        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 p-6"
        >

          {/* Topic */}
          <div>
            <label
              htmlFor="debate-topic"
              className="mb-2 block text-sm font-medium"
            >
              Debate Topic
            </label>

            <input
              id="debate-topic"
              name="topic"
              value={form.topic}
              onChange={handleChange}
              placeholder="Enter debate topic"
              maxLength={200}
              required
              className={inputClass}
            />
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="debate-description"
              className="mb-2 block text-sm font-medium"
            >
              Description
            </label>

            <textarea
              id="debate-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Enter topic details and instructions..."
              rows={4}
              maxLength={3000}
              className={`${inputClass} resize-y`}
            />
          </div>

          {/* Date and Time */}
          <div className="grid gap-4 sm:grid-cols-2">

            <div>
              <label
                htmlFor="debate-date"
                className="mb-2 block text-sm font-medium"
              >
                Debate Date
              </label>

              <input
                id="debate-date"
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="debate-time"
                className="mb-2 block text-sm font-medium"
              >
                Debate Time
              </label>

              <input
                id="debate-time"
                type="time"
                name="time"
                value={form.time}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

          </div>

          {/* Duration */}
          <div>
            <label
              htmlFor="debate-duration"
              className="mb-2 block text-sm font-medium"
            >
              Duration (minutes)
            </label>

            <input
              id="debate-duration"
              type="number"
              name="duration"
              min={5}
              max={300}
              value={form.duration}
              onChange={handleChange}
              required
              className={inputClass}
            />
          </div>

          {/* Participants */}
          <div>

            <div className="mb-3 flex items-center justify-between">

              <h3 className="text-sm font-semibold">
                Select Participants
              </h3>

              <button
                type="button"
                onClick={toggleAll}
                disabled={studentsLoading || Boolean(studentsError)}
                className="text-xs font-semibold text-primary"
              >
                {allSelected ? "Deselect All" : "Select All"}
              </button>

            </div>

            <div className="relative mb-3">

              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />

              <input
                type="search"
                aria-label="Search participants"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search students..."
                className={`${inputClass} pl-10`}
              />

            </div>

            <div className="max-h-56 overflow-y-auto rounded-xl border border-border">

              {studentsLoading ? (

                <div className="flex justify-center p-6">
                  <LoaderCircle
                    size={24}
                    className="animate-spin text-primary"
                  />
                </div>

              ) : studentsError ? (

                <div className="p-5 text-center">
                  <p className="text-sm text-danger">
                    {studentsError}
                  </p>

                  <button
                    type="button"
                    onClick={fetchStudents}
                    className="mt-2 text-sm text-primary"
                  >
                    Try Again
                  </button>
                </div>

              ) : filteredStudents.length === 0 ? (

                <p className="p-5 text-center text-sm text-muted">
                  No students found
                </p>

              ) : (

                filteredStudents.map((student) => (

                  <label
                    key={student._id}
                    className="flex cursor-pointer items-center gap-3 border-b border-border p-3 last:border-0 hover:bg-background"
                  >

                    <input
                      type="checkbox"
                      checked={form.participants.includes(
                        student._id
                      )}
                      disabled={
                        !student.isActive &&
                        !form.participants.includes(student._id)
                      }
                      onChange={() => toggleStudent(student._id)}
                      className="h-4 w-4 accent-[#c27043]"
                    />

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f8eee7] text-sm font-semibold text-primary">
                      {student.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {student.name}
                      </p>

                      <p className="text-xs text-muted">
                        {student.studentId}
                        {!student.isActive && " · Inactive"}
                      </p>
                    </div>

                  </label>

                ))

              )}

            </div>

            <p className="mt-3 text-xs font-medium text-primary">
              {form.participants.length} students selected
            </p>

          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 border-t border-border pt-5">

            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border border-border px-5 py-3 text-sm font-medium hover:bg-background"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                loading ||
                studentsLoading ||
                Boolean(studentsError)
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
            >

              {loading && (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              )}

              {loading
                ? "Saving..."
                : isEdit
                ? "Save Changes"
                : "Create Debate"}

            </button>

          </div>

        </form>

      </div>
    </div>
  );
}