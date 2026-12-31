
import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  AlertCircle,
  Bell,
  Clock,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  RefreshCw,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  UserRound,
  ChevronDown,
  Palette,
  Keyboard,
  Smartphone,
} from "lucide-react";

import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";
import AppearanceSettings from "../../components/common/AppearanceSettings";
import PushNotificationSettings from "../../components/common/PushNotificationSettings";
import InstallApp from "../../components/common/InstallApp";

import {
  KeyboardShortcutSettings,
} from "../../components/common/KeyboardShortcuts";

import {
  getAdminSettings,
  updateAdminProfile,
  updateAdminPreferences,
  changeAdminPassword,
  revokeAdminSessions,
} from "../../services/adminSettingsService";

// ==========================================
// SHARED STYLES
// ==========================================

const inputClass =
  "w-full rounded-xl border border-border bg-background px-3.5 py-3 text-sm text-heading outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-heading transition hover:bg-background disabled:opacity-50";

const emptyPasswords = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

// ==========================================
// HELPERS
// ==========================================

const prefsFrom = (user) => ({
  defaultDebateDuration: String(
    user?.adminPreferences?.defaultDebateDuration ?? 30
  ),

  notificationRefreshSeconds: String(
    user?.adminPreferences?.notificationRefreshSeconds ?? 30
  ),
});

const profileFrom = (user) => ({
  name: user?.name || "",
  email: user?.email || "",
  currentPassword: "",
});

const displayDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
      }).format(date);
};

// ==========================================
// SETTINGS ACCORDION
// ==========================================

function SettingsAccordion({
  id,
  icon: Icon,
  title,
  description,
  open,
  onToggle,
  children,
}) {
  return (
    <section className="w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-surface">

      <button
        id={`${id}-header`}
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`${id}-content`}
        className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-background sm:gap-4 sm:p-5"
      >

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">

          <Icon size={21} aria-hidden="true" />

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
// PASSWORD FIELD
// ==========================================

function PasswordField({
  label,
  value,
  onChange,
  current = false,
  disabled,
  required = true,
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">

      <label
        htmlFor={id}
        className="block text-sm font-semibold text-heading"
      >

        {label}

      </label>

      <div className="relative">

        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={
            current
              ? "current-password"
              : "new-password"
          }
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          maxLength={current ? 1024 : 72}
          required={required}
          disabled={disabled}
          className={`${inputClass} pr-12`}
        />

        <button
          type="button"
          aria-label={
            visible
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
          onClick={() =>
            setVisible((previous) => !previous)
          }
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted transition hover:text-heading"
        >

          {visible
            ? <EyeOff size={18} />
            : <Eye size={18} />}

        </button>

      </div>

    </div>
  );
}

// ==========================================
// SAVE BUTTON
// ==========================================

function SaveButton({
  busy,
  disabled,
  label = "Save changes",
}) {
  return (
    <button
      type="submit"
      disabled={disabled || busy}
      className={primaryButton}
    >

      {busy ? (
        <LoaderCircle
          size={16}
          className="animate-spin"
        />
      ) : (
        <Save size={16} aria-hidden="true" />
      )}

      {busy ? "Saving..." : label}

    </button>
  );
}

// ==========================================
// MAIN ADMIN SETTINGS
// ==========================================

export default function Settings() {
  const {
    user,
    updateCurrentUser,
    clearSession,
    logout,
  } = useAuth();

  const navigate = useNavigate();

  const [profile, setProfile] = useState(() =>
    profileFrom(user)
  );

  const [preferences, setPreferences] = useState(() =>
    prefsFrom(user)
  );

  const [passwords, setPasswords] = useState(emptyPasswords);
  const [revokePassword, setRevokePassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState("");

  const [openSection, setOpenSection] = useState(null);

  const actionLock = useRef(false);

  // ==========================================
  // ACCORDION TOGGLE
  // ==========================================

  const toggleSection = (section) => {
    setOpenSection((previous) =>
      previous === section ? null : section
    );
  };

  // ==========================================
  // LOAD ADMIN SETTINGS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setLoadError("");

    getAdminSettings(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;

        updateCurrentUser(data.user);
        setProfile(profileFrom(data.user));
        setPreferences(prefsFrom(data.user));
      })
      .catch((error) => {
        if (controller.signal.aborted) return;

        if (error.response?.status === 401) {

          clearSession();
          navigate("/login", { replace: true });

          toast.error(
            "Your session has expired. Sign in again."
          );

        } else {

          setLoadError(
            error.response?.data?.message ||
              "Unable to load settings"
          );

        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();

  }, [reload, updateCurrentUser, clearSession, navigate]);

  // ==========================================
  // ERROR HANDLING
  // ==========================================

  const handleError = (error, fallback) => {
    if (error.response?.status === 401) {

      clearSession();
      navigate("/login", { replace: true });

      toast.error(
        "Your session has expired. Sign in again."
      );

      return;
    }

    toast.error(
      error.response?.data?.message || fallback
    );
  };

  const runAction = async (name, action, fallback) => {
    if (actionLock.current) return;

    actionLock.current = true;
    setBusy(name);

    try {

      await action();

    } catch (error) {

      handleError(error, fallback);

    } finally {

      actionLock.current = false;
      setBusy("");

    }
  };

  // ==========================================
  // FORM HELPERS
  // ==========================================

  const updateProfileField = (key, value) => {
    setProfile((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const updatePasswordField = (key, value) => {
    setPasswords((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const changingEmail =
    profile.email.trim().toLowerCase() !==
    (user?.email || "").toLowerCase();

  const profileChanged =
    profile.name.trim() !== (user?.name || "") ||
    changingEmail;

  const savedPreferences = prefsFrom(user);

  const preferencesChanged = Object.keys(
    savedPreferences
  ).some(
    (key) => savedPreferences[key] !== preferences[key]
  );

  const formDisabled =
    loading || Boolean(loadError) || Boolean(busy);

  // ==========================================
  // UPDATE PROFILE
  // ==========================================

  const saveProfile = (event) => {
    event.preventDefault();

    if (formDisabled || !profileChanged) return;

    if (changingEmail && !profile.currentPassword) {
      return toast.error(
        "Enter your current password to change email"
      );
    }

    runAction(
      "profile",
      async () => {

        const response = await updateAdminProfile({
          name: profile.name.trim(),
          email: profile.email.trim().toLowerCase(),

          ...(changingEmail
            ? { currentPassword: profile.currentPassword }
            : {}),
        });

        updateCurrentUser(response.user);
        setProfile(profileFrom(response.user));

        toast.success(
          response.message || "Profile updated"
        );

      },
      "Unable to update profile"
    );
  };

  // ==========================================
  // SAVE WORKSPACE PREFERENCES
  // ==========================================

  const savePreferences = (event) => {
    event.preventDefault();

    if (formDisabled || !preferencesChanged) return;

    const defaultDebateDuration = Number(
      preferences.defaultDebateDuration
    );

    const notificationRefreshSeconds = Number(
      preferences.notificationRefreshSeconds
    );

    if (
      !Number.isInteger(defaultDebateDuration) ||
      defaultDebateDuration < 5 ||
      defaultDebateDuration > 300
    ) {
      return toast.error(
        "Default duration must be 5–300 minutes"
      );
    }

    runAction(
      "preferences",
      async () => {

        const response = await updateAdminPreferences({
          defaultDebateDuration,
          notificationRefreshSeconds,
        });

        updateCurrentUser(response.user);
        setPreferences(prefsFrom(response.user));

        toast.success(
          response.message || "Preferences saved"
        );

      },
      "Unable to save preferences"
    );
  };

  // ==========================================
  // SESSION MANAGEMENT
  // ==========================================

  const finishSession = (message) => {
    setPasswords(emptyPasswords);
    setRevokePassword("");

    clearSession();

    toast.success(message);

    navigate("/login", { replace: true });
  };

  // ==========================================
  // CHANGE PASSWORD
  // ==========================================

  const savePassword = (event) => {
    event.preventDefault();

    if (formDisabled) return;

    if (
      passwords.newPassword.length < 12 ||
      new TextEncoder().encode(passwords.newPassword).length > 72
    ) {
      return toast.error(
        "Use at least 12 characters and at most 72 UTF-8 bytes"
      );
    }

    if (
      passwords.newPassword !== passwords.confirmPassword
    ) {
      return toast.error("Passwords do not match");
    }

    if (
      passwords.currentPassword === passwords.newPassword
    ) {
      return toast.error("Choose a different password");
    }

    if (
      !window.confirm(
        "Change your password and sign out of all devices?"
      )
    ) {
      return;
    }

    runAction(
      "password",
      async () => {

        const response = await changeAdminPassword({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        });

        finishSession(
          response.message ||
            "Password changed. Please log in again."
        );

      },
      "Unable to change password"
    );
  };

  // ==========================================
  // SIGN OUT ALL DEVICES
  // ==========================================

  const revokeSessions = (event) => {
    event.preventDefault();

    if (formDisabled || !revokePassword) return;

    if (
      !window.confirm(
        "Sign out every device, including this one?"
      )
    ) {
      return;
    }

    runAction(
      "revoke",
      async () => {

        const response = await revokeAdminSessions(
          revokePassword
        );

        finishSession(
          response.message || "All sessions signed out"
        );

      },
      "Unable to sign out of all sessions"
    );
  };

  // ==========================================
  // CURRENT DEVICE LOGOUT
  // ==========================================

  const handleLogout = () => {
    runAction(
      "logout",
      async () => {

        await logout();

        toast.success("Logged out successfully");

        navigate("/login", { replace: true });

      },
      "Unable to logout"
    );
  };

  return (
    <div className="w-full min-w-0 space-y-5">

      {/* ==========================================
          PAGE HEADER
      ========================================== */}

      <section className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <h1 className="text-2xl font-bold tracking-tight text-heading sm:text-3xl">

            Settings

          </h1>

          <p className="mt-1 text-sm text-muted">

            Manage your account, security and workspace preferences.

          </p>

        </div>

        <button
          type="button"
          disabled={loading || Boolean(busy)}
          onClick={() =>
            setReload((value) => value + 1)
          }
          aria-label="Refresh settings"
          title="Refresh settings"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-muted transition hover:bg-background hover:text-primary disabled:opacity-50"
        >

          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />

        </button>

      </section>

      <div className="space-y-3">

        {/* LOADING STATE */}

        {loading ? (

          <div
            role="status"
            className="flex min-h-48 items-center justify-center gap-2 rounded-2xl border border-border bg-surface text-sm text-muted"
          >

            <LoaderCircle
              size={24}
              className="animate-spin text-primary"
            />

            Loading settings...

          </div>

        ) : loadError ? (

          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-heading"
          >

            <AlertCircle
              size={20}
              className="shrink-0 text-danger"
            />

            <span className="flex-1">
              {loadError}
            </span>

            <button
              type="button"
              onClick={() =>
                setReload((value) => value + 1)
              }
              className="font-semibold text-primary underline"
            >

              Try again

            </button>

          </div>

        ) : (

          <>

            {/* ==========================================
                ADMIN PROFILE SUMMARY
            ========================================== */}

            <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">

              <div className="flex flex-col items-center gap-4 sm:flex-row">

                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary-soft text-3xl font-bold text-primary">

                  {user?.name?.charAt(0).toUpperCase() || "A"}

                </div>

                <div className="min-w-0 flex-1 text-center sm:text-left">

                  <h2 className="break-words text-xl font-bold text-heading sm:text-2xl">

                    {user?.name}

                  </h2>

                  <p className="mt-1 break-all text-sm text-muted">

                    {user?.email}

                  </p>

                  <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5">

                    <ShieldCheck
                      size={15}
                      className="text-success"
                    />

                    <span className="text-xs font-medium text-heading">

                      Administrator

                    </span>

                  </div>

                </div>

                <div className="text-center sm:text-right">

                  <p className="text-xs text-muted">
                    Joined On
                  </p>

                  <p className="mt-1 text-sm font-medium text-heading">

                    {displayDate(user?.createdAt)}

                  </p>

                </div>

              </div>

            </section>

            {/* ==========================================
                ACCOUNT INFORMATION
            ========================================== */}

            <SettingsAccordion
              id="account"
              icon={UserRound}
              title="Account Information"
              description="Manage your name and email address"
              open={openSection === "account"}
              onToggle={() => toggleSection("account")}
            >

              <form
                onSubmit={saveProfile}
                className="space-y-4"
              >

                <div className="grid gap-4 sm:grid-cols-2">

                  <div className="space-y-1.5">

                    <label
                      htmlFor="admin-name"
                      className="block text-sm font-semibold text-heading"
                    >
                      Full name
                    </label>

                    <input
                      id="admin-name"
                      value={profile.name}
                      onChange={(event) =>
                        updateProfileField(
                          "name",
                          event.target.value
                        )
                      }
                      autoComplete="name"
                      maxLength={100}
                      required
                      disabled={formDisabled}
                      className={inputClass}
                    />

                  </div>

                  <div className="space-y-1.5">

                    <label
                      htmlFor="admin-email"
                      className="block text-sm font-semibold text-heading"
                    >
                      Email address
                    </label>

                    <input
                      id="admin-email"
                      type="email"
                      value={profile.email}
                      onChange={(event) =>
                        updateProfileField(
                          "email",
                          event.target.value
                        )
                      }
                      autoComplete="email"
                      maxLength={254}
                      required
                      disabled={formDisabled}
                      className={inputClass}
                    />

                    <p className="text-xs text-muted">
                      Use this email next time you log in.
                    </p>

                  </div>

                </div>

                {changingEmail && (

                  <PasswordField
                    label="Current password"
                    value={profile.currentPassword}
                    onChange={(value) =>
                      updateProfileField(
                        "currentPassword",
                        value
                      )
                    }
                    current
                    disabled={formDisabled}
                  />

                )}

                <div className="flex justify-end border-t border-border pt-4">

                  <SaveButton
                    busy={busy === "profile"}
                    disabled={
                      formDisabled || !profileChanged
                    }
                    label="Save profile"
                  />

                </div>

              </form>

            </SettingsAccordion>

            {/* ==========================================
                CHANGE PASSWORD
            ========================================== */}

            <SettingsAccordion
              id="password"
              icon={LockKeyhole}
              title="Change Password"
              description="Manage your login credentials"
              open={openSection === "password"}
              onToggle={() => toggleSection("password")}
            >

              <form
                onSubmit={savePassword}
                className="space-y-4"
              >

                <PasswordField
                  label="Current password"
                  value={passwords.currentPassword}
                  onChange={(value) =>
                    updatePasswordField(
                      "currentPassword",
                      value
                    )
                  }
                  current
                  disabled={formDisabled}
                />

                <div className="grid gap-4 sm:grid-cols-2">

                  <PasswordField
                    label="New password"
                    value={passwords.newPassword}
                    onChange={(value) =>
                      updatePasswordField(
                        "newPassword",
                        value
                      )
                    }
                    disabled={formDisabled}
                  />

                  <PasswordField
                    label="Confirm new password"
                    value={passwords.confirmPassword}
                    onChange={(value) =>
                      updatePasswordField(
                        "confirmPassword",
                        value
                      )
                    }
                    disabled={formDisabled}
                  />

                </div>

                <p className="text-xs leading-relaxed text-muted">

                  Use at least 12 characters and no more than 72 UTF-8 bytes.
                  Changing your password signs out all existing admin sessions.

                </p>

                <div className="flex justify-end border-t border-border pt-4">

                  <SaveButton
                    busy={busy === "password"}
                    disabled={
                      formDisabled ||
                      !passwords.currentPassword ||
                      !passwords.newPassword ||
                      !passwords.confirmPassword
                    }
                    label="Change password"
                  />

                </div>

              </form>

            </SettingsAccordion>

            {/* ==========================================
                ACCOUNT SECURITY
            ========================================== */}

            <SettingsAccordion
              id="security"
              icon={ShieldCheck}
              title="Account Security"
              description="Manage your active sessions and devices"
              open={openSection === "security"}
              onToggle={() => toggleSection("security")}
            >

              <form
                onSubmit={revokeSessions}
                className="space-y-4"
              >

                <PasswordField
                  label="Current password"
                  value={revokePassword}
                  onChange={setRevokePassword}
                  current
                  disabled={formDisabled}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <p className="text-xs text-muted">

                    Sign out all devices, including your current session.

                  </p>

                  <button
                    type="submit"
                    disabled={
                      formDisabled || !revokePassword
                    }
                    className="flex items-center justify-center gap-2 rounded-xl border border-danger/30 px-4 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger/10 disabled:opacity-50"
                  >

                    {busy === "revoke" ? (

                      <LoaderCircle
                        size={16}
                        className="animate-spin"
                      />

                    ) : (

                      <ShieldCheck size={16} />

                    )}

                    Sign out all devices

                  </button>

                </div>

              </form>

              {/* Current Device */}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">

                <div>

                  <p className="text-sm font-semibold text-heading">

                    Current device

                  </p>

                  <p className="mt-1 text-xs text-muted">

                    Sign out of this browser.

                  </p>

                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={Boolean(busy)}
                  className={secondaryButton}
                >

                  {busy === "logout" ? (

                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />

                  ) : (

                    <LogOut size={16} />

                  )}

                  Logout

                </button>

              </div>

            </SettingsAccordion>

            {/* ==========================================
                WORKSPACE PREFERENCES
            ========================================== */}

            <SettingsAccordion
              id="workspace"
              icon={SettingsIcon}
              title="Workspace Preferences"
              description="Manage debate defaults and refresh settings"
              open={openSection === "workspace"}
              onToggle={() => toggleSection("workspace")}
            >

              <form
                onSubmit={savePreferences}
                className="space-y-5"
              >

                <div className="grid gap-4 sm:grid-cols-2">

                  {/* Default Debate Duration */}

                  <div className="space-y-1.5">

                    <label
                      htmlFor="default-duration"
                      className="flex items-center gap-2 text-sm font-semibold text-heading"
                    >

                      <Clock
                        size={16}
                        className="text-muted"
                      />

                      Default debate duration

                    </label>

                    <div className="flex items-center gap-2">

                      <input
                        id="default-duration"
                        type="number"
                        min={5}
                        max={300}
                        step={1}
                        value={preferences.defaultDebateDuration}
                        onChange={(event) =>
                          setPreferences((previous) => ({
                            ...previous,
                            defaultDebateDuration:
                              event.target.value,
                          }))
                        }
                        required
                        disabled={formDisabled}
                        className={inputClass}
                      />

                      <span className="shrink-0 text-xs text-muted">

                        minutes

                      </span>

                    </div>

                    <p className="text-xs text-muted">

                      Default duration for new debates.

                    </p>

                  </div>

                  {/* Notification Refresh */}

                  <div className="space-y-1.5">

                    <label
                      htmlFor="notification-refresh"
                      className="flex items-center gap-2 text-sm font-semibold text-heading"
                    >

                      <Bell
                        size={16}
                        className="text-muted"
                      />

                      Notification refresh

                    </label>

                    <select
                      id="notification-refresh"
                      value={preferences.notificationRefreshSeconds}
                      onChange={(event) =>
                        setPreferences((previous) => ({
                          ...previous,
                          notificationRefreshSeconds:
                            event.target.value,
                        }))
                      }
                      disabled={formDisabled}
                      className={inputClass}
                    >

                      {[15, 30, 60, 120].map((seconds) => (

                        <option
                          key={seconds}
                          value={seconds}
                        >

                          Every {seconds} seconds

                        </option>

                      ))}

                    </select>

                    <p className="text-xs text-muted">

                      Automatic notification checks while the app is open.

                    </p>

                  </div>

                </div>

                <div className="flex justify-end border-t border-border pt-4">

                  <SaveButton
                    busy={busy === "preferences"}
                    disabled={
                      formDisabled || !preferencesChanged
                    }
                    label="Save preferences"
                  />

                </div>

              </form>

            </SettingsAccordion>

          </>

        )}

        {/* ==========================================
            APPEARANCE
        ========================================== */}

        <SettingsAccordion
          id="appearance"
          icon={Palette}
          title="Appearance"
          description="Customize theme and accent colors"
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
          icon={Keyboard}
          title="Keyboard Shortcuts"
          description="Manage keyboard navigation shortcuts"
          open={openSection === "keyboard"}
          onToggle={() => toggleSection("keyboard")}
        >

          <KeyboardShortcutSettings role="admin" />

        </SettingsAccordion>

        {/* ==========================================
            PUSH NOTIFICATIONS
        ========================================== */}

        <SettingsAccordion
          id="notifications"
          icon={Bell}
          title="Push Notifications"
          description="Manage device notifications"
          open={openSection === "notifications"}
          onToggle={() => toggleSection("notifications")}
        >

          <PushNotificationSettings />

        </SettingsAccordion>

        {/* ==========================================
            INSTALL APP
        ========================================== */}

        <SettingsAccordion
          id="install"
          icon={Smartphone}
          title="Install App"
          description="Install RP DebateHub on your device"
          open={openSection === "install"}
          onToggle={() => toggleSection("install")}
        >

          <InstallApp />

        </SettingsAccordion>

      </div>

    </div>
  );
}
