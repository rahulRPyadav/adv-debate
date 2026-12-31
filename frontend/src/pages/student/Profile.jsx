
import { useState } from "react";

import {
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
  Palette,
  Bell,
  Smartphone,
  ChevronDown,
  Keyboard,
} from "lucide-react";

import toast from "react-hot-toast";

import useStudentData from "../../hooks/useStudentData";
import { ProfilePhotoEditor } from "../../components/student/StudentPhoto";
import AppearanceSettings from "../../components/common/AppearanceSettings";
import PushNotificationSettings from "../../components/common/PushNotificationSettings";
import InstallApp from "../../components/common/InstallApp";

import {
  KeyboardShortcutSettings,
} from "../../components/common/KeyboardShortcuts";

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

// ==========================================
// SETTINGS ACCORDION
// ==========================================

function SettingsAccordion({
  id,
  title,
  description,
  icon: Icon,
  open,
  onToggle,
  children,
}) {
  return (
    <section className="w-full overflow-hidden rounded-2xl border border-border bg-surface">

      <button
        id={`${id}-header`}
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`${id}-content`}
        className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-background sm:gap-4 sm:p-5"
      >

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">

          <Icon size={21} />

        </div>

        <div className="min-w-0 flex-1">

          <h2 className="text-sm font-semibold text-heading sm:text-base">
            {title}
          </h2>

          <p className="mt-1 text-xs text-muted">
            {description}
          </p>

        </div>

        <ChevronDown
          size={20}
          className={`shrink-0 text-muted transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />

      </button>

      <div
        id={`${id}-content`}
        role="region"
        aria-labelledby={`${id}-header`}
        hidden={!open}
        className="border-t border-border p-4 sm:p-5"
      >

        {children}

      </div>

    </section>
  );
}

// ==========================================
// MAIN STUDENT PROFILE
// ==========================================

export default function Profile() {
  const state = useStudentData(getMyProfile);

  const [form, setForm] = useState(emptyForm);
  const [visible, setVisible] = useState({});
  const [saving, setSaving] = useState(false);
  const [openSection, setOpenSection] = useState(null);

  const student = state.data?.student;

  // Toggle accordion

  const toggleSection = (section) => {
    setOpenSection((previous) =>
      previous === section ? null : section
    );
  };

  // ==========================================
  // CHANGE PASSWORD
  // ==========================================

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
      return toast.error("New password must be different");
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
    <div className="w-full min-w-0 space-y-5">

      {/* PAGE HEADER */}

      <PageHeader
        title="My Profile"
        description="Manage your account and preferences."
        onRefresh={state.refresh}
      />

      <div className="space-y-3">

        <DataState {...state}>

          {student && (

            <div className="space-y-3">

              {/* ==========================================
                  PROFILE SUMMARY
              ========================================== */}

              <Card>

                <div className="flex flex-col items-center gap-5 sm:flex-row">

                  <div className="shrink-0">

                    <ProfilePhotoEditor
                      name={student.name}
                    />

                  </div>

                  <div className="min-w-0 flex-1 text-center sm:text-left">

                    <h2 className="break-words text-xl font-bold text-heading sm:text-2xl">

                      {student.name}

                    </h2>

                    <p className="mt-1 text-sm text-muted">

                      {student.studentId}

                    </p>

                    <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5">

                      <span className="h-2 w-2 rounded-full bg-success" />

                      <span className="text-xs font-medium text-heading">
                        Active Student
                      </span>

                    </div>

                  </div>

                </div>

              </Card>

              {/* ==========================================
                  ACCOUNT INFORMATION
              ========================================== */}

              <SettingsAccordion
                id="account"
                title="Account Information"
                description="View your personal details"
                icon={UserRound}
                open={openSection === "account"}
                onToggle={() => toggleSection("account")}
              >

                <div className="grid gap-3 sm:grid-cols-2">

                  {[
                    ["Full Name", student.name],
                    ["Email Address", student.email],
                    ["Student ID", student.studentId],
                    ["Account Role", "Student"],
                    ["Joined On", formatDate(student.createdAt)],
                  ].map(([label, value]) => (

                    <div
                      key={label}
                      className="min-w-0 rounded-xl border border-border bg-background p-3"
                    >

                      <p className="text-xs font-medium text-muted">

                        {label}

                      </p>

                      <p className="mt-1.5 break-words text-sm font-medium text-heading">

                        {value || "—"}

                      </p>

                    </div>

                  ))}

                </div>

                <p className="mt-4 text-xs text-muted">
                  Contact your administrator to update account information.
                </p>

              </SettingsAccordion>

              {/* ==========================================
                  CHANGE PASSWORD
              ========================================== */}

              <SettingsAccordion
                id="password"
                title="Change Password"
                description="Manage your account security"
                icon={LockKeyhole}
                open={openSection === "password"}
                onToggle={() => toggleSection("password")}
              >

                <form
                  onSubmit={handleSubmit}
                  className="space-y-4"
                >

                  {[
                    ["currentPassword", "Current Password"],
                    ["newPassword", "New Password"],
                    ["confirmPassword", "Confirm New Password"],
                  ].map(([key, label]) => (

                    <div key={key}>

                      <label
                        htmlFor={key}
                        className="mb-2 block text-sm font-medium text-heading"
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
                          className="w-full rounded-xl border border-border bg-background py-3 pl-4 pr-12 text-sm text-heading outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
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
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition hover:text-heading"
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
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50"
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

              </SettingsAccordion>

            </div>

          )}

        </DataState>

        {/* ==========================================
            APPEARANCE SETTINGS
        ========================================== */}

        <SettingsAccordion
          id="appearance"
          title="Appearance"
          description="Customize theme and accent colors"
          icon={Palette}
          open={openSection === "appearance"}
          onToggle={() => toggleSection("appearance")}
        >

          <AppearanceSettings />

        </SettingsAccordion>

        {/* ==========================================
            KEYBOARD SHORTCUTS
        ========================================== */}

        <SettingsAccordion
          id="keyboard"
          title="Keyboard Shortcuts"
          description="Manage keyboard navigation shortcuts"
          icon={Keyboard}
          open={openSection === "keyboard"}
          onToggle={() => toggleSection("keyboard")}
        >

          <KeyboardShortcutSettings role="student" />

        </SettingsAccordion>

        {/* ==========================================
            PUSH NOTIFICATIONS
        ========================================== */}

        <SettingsAccordion
          id="notifications"
          title="Push Notifications"
          description="Manage device notifications"
          icon={Bell}
          open={openSection === "notifications"}
          onToggle={() => toggleSection("notifications")}
        >

          <PushNotificationSettings />

        </SettingsAccordion>

        {/* ==========================================
            INSTALL PWA APP
        ========================================== */}

        <SettingsAccordion
          id="install"
          title="Install App"
          description="Install RP DebateHub on your device"
          icon={Smartphone}
          open={openSection === "install"}
          onToggle={() => toggleSection("install")}
        >

          <InstallApp />

        </SettingsAccordion>

      </div>

    </div>
  );
}
