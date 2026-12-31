
import { useEffect, useRef, useState } from "react";

import {
  AlertCircle,
  LoaderCircle,
  Megaphone,
  Search,
  Send,
  X,
} from "lucide-react";

import toast from "react-hot-toast";
import { getStudents } from "../../services/studentService";
import { sendAnnouncement } from "../../services/notificationService";

export default function AnnouncementComposer({ onClose }) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState("all");
  const [students, setStudents] = useState(null);
  const [studentError, setStudentError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState([]);
  const [sending, setSending] = useState(false);

  const sendingRef = useRef(false);
  const titleInput = useRef(null);

  useEffect(() => {
    titleInput.current?.focus();
  }, []);

  // Fetch students only for targeted announcements
  useEffect(() => {
    if (audience !== "selected" || students !== null) return;

    let cancelled = false;
    setStudentError("");

    getStudents()
      .then((data) => {
        if (!cancelled) {
          setStudents(
            (data.students || []).filter(
              (student) => student.isActive
            )
          );
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setStudentError(
            error.response?.data?.message ||
              "Unable to load active students"
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [audience, students, retryCount]);

  const query = search.trim().toLowerCase();

  const visibleStudents = (students || []).filter((student) =>
    [student.name, student.email, student.studentId].some(
      (value) =>
        String(value || "").toLowerCase().includes(query)
    )
  );

  const toggleStudent = (id) => {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id]
    );
  };

  const selectVisible = () => {
    setSelected((previous) => [
      ...new Set([
        ...previous,
        ...visibleStudents.map((student) => student._id),
      ]),
    ]);
  };

  const canSend =
    Boolean(title.trim() && message.trim()) &&
    title.trim().length <= 150 &&
    message.trim().length <= 1000 &&
    (
      audience === "all" ||
      (students !== null && selected.length > 0)
    );

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!canSend || sendingRef.current) return;

    const target =
      audience === "all"
        ? "all active students"
        : `${selected.length} selected student${
            selected.length === 1 ? "" : "s"
          }`;

    if (!window.confirm(`Send this announcement to ${target}?`)) {
      return;
    }

    sendingRef.current = true;
    setSending(true);

    try {
      const response = await sendAnnouncement({
        title: title.trim(),
        message: message.trim(),
        audience,
        studentIds: audience === "selected" ? selected : [],
      });

      const count = response.recipientCount;

      toast.success(
        Number.isFinite(count)
          ? `Announcement sent to ${count} student${
              count === 1 ? "" : "s"
            }`
          : "Announcement sent successfully"
      );

      onClose();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to send announcement"
      );
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  return (
    <section
      className="rounded-2xl border border-border bg-surface text-heading shadow-sm"
      aria-labelledby="announcement-heading"
    >

      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-6">

        <div className="flex items-center gap-3">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Megaphone size={20} aria-hidden="true" />
          </div>

          <div>
            <h2
              id="announcement-heading"
              className="font-bold text-heading"
            >
              New announcement
            </h2>

            <p className="mt-1 text-xs text-muted">
              Send an in-app update to active students.
            </p>
          </div>

        </div>

        <button
          type="button"
          aria-label="Close announcement"
          disabled={sending}
          onClick={onClose}
          className="rounded-lg p-2 text-muted transition hover:bg-background hover:text-heading disabled:opacity-40"
        >
          <X size={20} aria-hidden="true" />
        </button>

      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 p-5 sm:p-6"
      >

        {/* Title */}
        <div className="space-y-1.5">

          <label
            htmlFor="announcement-title"
            className="block text-sm font-semibold text-heading"
          >
            Title
          </label>

          <input
            ref={titleInput}
            id="announcement-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={150}
            required
            disabled={sending}
            placeholder="e.g. Tomorrow's debate schedule"
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-3 text-sm text-heading outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
          />

          <p className="text-right text-xs text-muted">
            {title.length}/150
          </p>

        </div>

        {/* Message */}
        <div className="space-y-1.5">

          <label
            htmlFor="announcement-message"
            className="block text-sm font-semibold text-heading"
          >
            Message
          </label>

          <textarea
            id="announcement-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={1000}
            required
            rows={4}
            disabled={sending}
            placeholder="Write your announcement here..."
            className="w-full resize-y rounded-xl border border-border bg-surface px-3.5 py-3 text-sm text-heading outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
          />

          <p className="text-right text-xs text-muted">
            {message.length}/1000
          </p>

        </div>

        {/* Audience */}
        <fieldset disabled={sending} className="space-y-3">

          <legend className="text-sm font-semibold text-heading">
            Send to
          </legend>

          <div className="grid gap-3 sm:grid-cols-2">

            {[
              {
                value: "all",
                label: "All active students",
              },
              {
                value: "selected",
                label: "Selected students",
              },
            ].map((option) => (

              <label
                key={option.value}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm text-heading transition-all focus-within:ring-2 focus-within:ring-primary/20 ${
                  audience === option.value
                    ? "border-primary bg-primary-soft font-semibold"
                    : "border-border bg-surface hover:border-primary hover:bg-background"
                }`}
              >

                <input
                  type="radio"
                  name="announcement-audience"
                  value={option.value}
                  checked={audience === option.value}
                  onChange={(event) =>
                    setAudience(event.target.value)
                  }
                  className="h-4 w-4 shrink-0 accent-primary"
                />

                {option.label}

              </label>

            ))}

          </div>

          {/* Student Selection */}
          {audience === "selected" && (

            <div className="overflow-hidden rounded-xl border border-border bg-surface">

              <div className="border-b border-border bg-background p-3 sm:p-4">

                <label className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 transition focus-within:border-primary">

                  <Search
                    size={17}
                    className="shrink-0 text-muted"
                    aria-hidden="true"
                  />

                  <input
                    aria-label="Search active students"
                    value={search}
                    onChange={(event) =>
                      setSearch(event.target.value)
                    }
                    placeholder="Search name, email or student ID"
                    className="min-w-0 flex-1 bg-transparent text-sm text-heading outline-none placeholder:text-muted"
                  />

                </label>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">

                  <span className="font-semibold text-heading">
                    {selected.length} selected
                  </span>

                  <div className="flex flex-wrap gap-3">

                    <button
                      type="button"
                      onClick={selectVisible}
                      disabled={!visibleStudents.length}
                      className="font-semibold text-primary disabled:opacity-40"
                    >
                      Select visible
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelected([])}
                      disabled={!selected.length}
                      className="font-medium text-muted hover:text-heading disabled:opacity-40"
                    >
                      Clear selection
                    </button>

                  </div>

                </div>

              </div>

              <div className="max-h-64 overflow-y-auto">

                {studentError ? (

                  <div
                    role="alert"
                    className="flex items-center gap-2 p-4 text-sm text-danger"
                  >

                    <AlertCircle
                      size={17}
                      className="shrink-0"
                    />

                    <span className="flex-1">
                      {studentError}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setRetryCount((count) => count + 1)
                      }
                      className="font-semibold underline"
                    >
                      Retry
                    </button>

                  </div>

                ) : students === null ? (

                  <div
                    className="flex justify-center p-6"
                    role="status"
                    aria-label="Loading students"
                  >

                    <LoaderCircle
                      size={22}
                      className="animate-spin text-primary"
                    />

                  </div>

                ) : !visibleStudents.length ? (

                  <p className="p-5 text-center text-sm text-muted">
                    No active students found.
                  </p>

                ) : (

                  visibleStudents.map((student) => (

                    <label
                      key={student._id}
                      className={`flex cursor-pointer items-center gap-3 border-b border-border px-4 py-3 text-heading transition last:border-0 ${
                        selected.includes(student._id)
                          ? "bg-primary-soft"
                          : "hover:bg-background"
                      }`}
                    >

                      <input
                        type="checkbox"
                        checked={selected.includes(student._id)}
                        onChange={() =>
                          toggleStudent(student._id)
                        }
                        className="h-4 w-4 shrink-0 accent-primary"
                      />

                      <div className="min-w-0 flex-1">

                        <p className="break-words text-sm font-semibold text-heading">
                          {student.name}
                        </p>

                        <p className="break-words text-xs text-muted">
                          {student.studentId || student.email}
                        </p>

                      </div>

                    </label>

                  ))

                )}

              </div>

            </div>

          )}

        </fieldset>

        {/* Footer Actions */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">

          <button
            type="button"
            disabled={sending}
            onClick={onClose}
            className="rounded-xl border border-border bg-surface px-4 py-3 text-sm font-semibold text-heading transition hover:bg-background disabled:opacity-40"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={!canSend || sending}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50"
          >

            {sending ? (
              <LoaderCircle
                size={17}
                className="animate-spin"
              />
            ) : (
              <Send size={17} aria-hidden="true" />
            )}

            {sending ? "Sending..." : "Send announcement"}

          </button>

        </div>

      </form>

    </section>
  );
}
