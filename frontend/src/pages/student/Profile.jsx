import { useState } from "react";

import {
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import useStudentData from "../../hooks/useStudentData";
import { ProfilePhotoEditor } from "../../components/student/StudentPhoto";
import AppearanceSettings from "../../components/common/AppearanceSettings";
import InstallApp from "../../components/common/InstallApp";

import {
  getMyProfile,
  changePassword,
} from "../../services/studentPortalService";

import {
  PageHeader,
  DataState,
  Card,
  formatDate,
} from "../../components/student/PortalUI";

const emptyForm = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export default function Profile() {
  const state = useStudentData(getMyProfile);

  const [form, setForm] = useState(emptyForm);
  const [visible, setVisible] = useState({});
  const [saving, setSaving] = useState(false);

  const student = state.data?.student;

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (form.newPassword.length < 12) {
      return toast.error(
        "New password must contain at least 12 characters"
      );
    }

    if (new TextEncoder().encode(form.newPassword).length > 72) {
      return toast.error("Password exceeds 72 UTF-8 bytes");
    }

    if (form.newPassword !== form.confirmPassword) {
      return toast.error("Passwords do not match");
    }

    if (form.currentPassword === form.newPassword) {
      return toast.error(
        "New password must be different"
      );
    }

    try {
      setSaving(true);

      const response = await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });

      toast.success(response.message);

      setForm(emptyForm);
      setVisible({});
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to change password"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">

      <PageHeader
        title="My Profile"
        description="Manage your personal account and password."
        onRefresh={state.refresh}
      />

      <DataState {...state}>

        {student && (
          <>
            <Card className="text-center">

              <ProfilePhotoEditor name={student.name} />

              <h2 className="mt-4 text-2xl font-bold">
                {student.name}
              </h2>

              <p className="mt-2 text-sm text-muted">
                {student.studentId}
              </p>

              <p className="mt-2 text-sm text-success">
                Active Student
              </p>

            </Card>

            <div className="grid items-start gap-5 xl:grid-cols-2">

              <Card>

                <h2 className="font-semibold">
                  Account Information
                </h2>

                <div className="mt-5 space-y-4">

                  {[
                    ["Full Name", student.name],
                    ["Email Address", student.email],
                    ["Student ID", student.studentId],
                    ["Account Role", "Student"],
                    ["Joined On", formatDate(student.createdAt)],
                  ].map(([label, value]) => (
                    <div key={label}>

                      <p className="mb-2 text-xs font-medium text-muted">
                        {label}
                      </p>

                      <div className="break-all rounded-xl bg-background p-3 text-sm">
                        {value || "—"}
                      </div>

                    </div>
                  ))}

                </div>

                <p className="mt-5 text-xs text-muted">
                  Contact your administrator to update account information.
                </p>

              </Card>

              <Card>

                <div className="flex items-center gap-2">

                  <LockKeyhole
                    size={20}
                    className="text-primary"
                  />

                  <h2 className="font-semibold">
                    Change Password
                  </h2>

                </div>

                <form
                  onSubmit={handleSubmit}
                  className="mt-5 space-y-4"
                >

                  {[
                    ["currentPassword", "Current Password"],
                    ["newPassword", "New Password"],
                    ["confirmPassword", "Confirm New Password"],
                  ].map(([key, label]) => (
                    <div key={key}>

                      <label
                        htmlFor={key}
                        className="mb-2 block text-sm font-medium"
                      >
                        {label}
                      </label>

                      <div className="relative">

                        <input
                          id={key}
                          type={visible[key] ? "text" : "password"}
                          autoComplete={
                            key === "currentPassword"
                              ? "current-password"
                              : "new-password"
                          }
                          required
                          disabled={saving}
                          value={form[key]}
                          onChange={(event) =>
                            setForm((previous) => ({
                              ...previous,
                              [key]: event.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-border py-3 pl-4 pr-12 text-sm outline-none focus:border-primary"
                        />

                        <button
                          type="button"
                          aria-label={
                            visible[key]
                              ? "Hide password"
                              : "Show password"
                          }
                          onClick={() =>
                            setVisible((previous) => ({
                              ...previous,
                              [key]: !previous[key],
                            }))
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                        >

                          {visible[key] ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}

                        </button>

                      </div>

                    </div>
                  ))}

                  <p className="text-xs text-muted">
                    Use at least 12 characters and choose a unique password.
                  </p>

                  <button
                    type="submit"
                    disabled={saving}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50"
                  >

                    {saving && (
                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />
                    )}

                    {saving ? "Updating..." : "Update Password"}

                  </button>

                </form>

              </Card>

            </div>

          </>
        )}

      </DataState>

      {/* Appearance Settings */}
      <AppearanceSettings />

      {/* Install PWA App */}
      <InstallApp />

    </div>
  );
}