import { useState, useEffect } from "react";

import {
  X,
  Eye,
  EyeOff,
  LoaderCircle,
  UserPlus,
  Pencil,
  KeyRound,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  createStudent,
  updateStudent,
  resetStudentPassword,
} from "../../services/studentService";

export default function StudentModal({
  mode,
  student,
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState({
    name: student?.name || "",
    email: student?.email || "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isEdit = mode === "edit";
  const isReset = mode === "password";

  const title = isReset
    ? "Reset Password"
    : isEdit
    ? "Edit Student"
    : "Add Student";

  const Icon = isReset
    ? KeyRound
    : isEdit
    ? Pencil
    : UserPlus;

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [loading, onClose]);

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!isEdit && form.password.length < 12) {
      toast.error("Password must contain at least 12 characters");
      return;
    }

    try {
      setLoading(true);

      let response;

      if (isReset) {
        response = await resetStudentPassword(
          student._id,
          form.password
        );
      } else if (isEdit) {
        response = await updateStudent(student._id, {
          name: form.name,
          email: form.email,
        });
      } else {
        response = await createStudent(form);
      }

      toast.success(response.message);
      onSuccess();
      onClose();

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={() => !loading && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-border bg-white shadow-xl"
      >

        {/* Header */}
        <div className="flex items-start justify-between border-b border-border p-6">

          <div className="flex items-center gap-4">

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f8eee7] text-primary">
              <Icon size={23} />
            </div>

            <div>
              <h2
                id="student-modal-title"
                className="text-xl font-bold"
              >
                {title}
              </h2>

              <p className="mt-1 text-xs text-muted">
                {isReset
                  ? `Set a new password for ${student?.name}`
                  : isEdit
                  ? "Update student information"
                  : "Create a new student account"}
              </p>
            </div>

          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-muted hover:bg-background"
          >
            <X size={20} />
          </button>

        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 p-6">

          {!isReset && (
            <>
              <div>
                <label
                  htmlFor="student-name"
                  className="mb-2 block text-sm font-medium"
                >
                  Full Name
                </label>

                <input
                  id="student-name"
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter student name"
                  required
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="student-email"
                  className="mb-2 block text-sm font-medium"
                >
                  Email Address
                </label>

                <input
                  id="student-email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="student@example.com"
                  required
                  className={inputClass}
                />
              </div>
            </>
          )}

          {!isEdit && (
            <div>

              <label
                htmlFor="student-password"
                className="mb-2 block text-sm font-medium"
              >
                {isReset ? "New Password" : "Password"}
              </label>

              <div className="relative">

                <input
                  id="student-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter strong password"
                  minLength={12}
                  autoComplete="new-password"
                  required
                  className={`${inputClass} pr-12`}
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted"
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>

              </div>

              <p className="mt-2 text-xs text-muted">
                Minimum 12 characters.
              </p>

            </div>
          )}

          {!isEdit && !isReset && (
            <div className="rounded-xl bg-background p-4 text-xs leading-relaxed text-muted">
              Student ID will be generated automatically.
              The student can sign in using the email and
              password provided above.
            </div>
          )}

          {/* Buttons */}
          <div className="flex justify-end gap-3 border-t border-border pt-5">

            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="rounded-xl border border-border px-5 py-3 text-sm font-medium hover:bg-background"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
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
                : isReset
                ? "Reset Password"
                : isEdit
                ? "Save Changes"
                : "Add Student"}
            </button>

          </div>

        </form>

      </div>
    </div>
  );
}