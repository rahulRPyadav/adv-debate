import { useEffect, useId, useRef, useState } from "react";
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
} from "lucide-react";

import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";
import AppearanceSettings from "../../components/common/AppearanceSettings";
import InstallApp from "../../components/common/InstallApp";

import {
  getAdminSettings,
  updateAdminProfile,
  updateAdminPreferences,
  changeAdminPassword,
  revokeAdminSessions,
} from "../../services/adminSettingsService";

const inputClass =
  "w-full rounded-xl border border-border bg-white px-3.5 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-background";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold hover:bg-background disabled:opacity-50";

const emptyPasswords = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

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

function Panel({
  icon: Icon,
  title,
  description,
  children,
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white">

      <div className="flex items-start gap-3 border-b border-border px-5 py-5 sm:px-6">

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f8eee7] text-primary">
          <Icon size={20} aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <h2 className="font-bold">{title}</h2>

          <p className="mt-1 text-xs leading-5 text-muted">
            {description}
          </p>
        </div>

      </div>

      <div className="p-5 sm:p-6">
        {children}
      </div>

    </section>
  );
}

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
        className="block text-sm font-semibold"
      >
        {label}
      </label>

      <div className="relative">

        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={
            current ? "current-password" : "new-password"
          }
          value={value}
          onChange={(event) => onChange(event.target.value)}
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
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted hover:bg-background"
        >
          {visible ? (
            <EyeOff size={17} />
          ) : (
            <Eye size={17} />
          )}
        </button>

      </div>

    </div>
  );
}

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
        <LoaderCircle size={16} className="animate-spin" />
      ) : (
        <Save size={16} aria-hidden="true" />
      )}

      {busy ? "Saving..." : label}
    </button>
  );
}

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

  const actionLock = useRef(false);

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
          toast.error("Your session has expired. Sign in again.");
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

  const handleError = (error, fallback) => {
    if (error.response?.status === 401) {
      clearSession();
      navigate("/login", { replace: true });
      toast.error("Your session has expired. Sign in again.");
      return;
    }

    toast.error(error.response?.data?.message || fallback);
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

        toast.success(response.message || "Profile updated");
      },
      "Unable to update profile"
    );
  };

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

  const finishSession = (message) => {
    setPasswords(emptyPasswords);
    setRevokePassword("");
    clearSession();
    toast.success(message);
    navigate("/login", { replace: true });
  };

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

    if (passwords.newPassword !== passwords.confirmPassword) {
      return toast.error("Passwords do not match");
    }

    if (passwords.currentPassword === passwords.newPassword) {
      return toast.error("Choose a different password");
    }

    if (
      !window.confirm(
        "Change your password and sign out of all devices?"
      )
    ) return;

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

  const revokeSessions = (event) => {
    event.preventDefault();

    if (formDisabled || !revokePassword) return;

    if (
      !window.confirm(
        "Sign out every device, including this one?"
      )
    ) return;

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
    <div className="mx-auto max-w-6xl space-y-6">

      <section className="flex flex-wrap items-start justify-between gap-3">

        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Settings
          </h1>

          <p className="mt-2 text-sm text-muted">
            Manage your administrator account and workspace preferences.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || Boolean(busy)}
          onClick={() => setReload((value) => value + 1)}
          className={secondaryButton}
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
            aria-hidden="true"
          />
          Refresh
        </button>

      </section>

      {loading ? (

        <div
          role="status"
          className="flex min-h-56 items-center justify-center gap-2 rounded-2xl border border-border bg-white text-sm text-muted"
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
          className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-danger"
        >
          <AlertCircle size={20} className="shrink-0" />

          <span className="flex-1">{loadError}</span>

          <button
            type="button"
            onClick={() => setReload((value) => value + 1)}
            className="font-semibold underline"
          >
            Try again
          </button>

        </div>

      ) : (

        <>

          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-white p-5 sm:p-6">

            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#f8eee7] text-xl font-bold text-primary">
              {user?.name?.charAt(0).toUpperCase() || "A"}
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="break-words text-base font-bold">
                {user?.name}
              </h2>

              <p className="mt-1 break-all text-sm text-muted">
                {user?.email}
              </p>
            </div>

            <div className="space-y-1 sm:text-right">

              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                <ShieldCheck size={15} aria-hidden="true" />
                Administrator
              </span>

              <p className="text-xs text-muted">
                Joined {displayDate(user?.createdAt)}
              </p>

            </div>

          </div>

          <div className="grid items-start gap-6 lg:grid-cols-2">

            <div className="space-y-6">

              <Panel
                icon={UserRound}
                title="Profile"
                description="Manage the name and email associated with your account."
              >

                <form
                  onSubmit={saveProfile}
                  className="space-y-4"
                >

                  <div className="space-y-1.5">

                    <label
                      htmlFor="admin-name"
                      className="block text-sm font-semibold"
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
                      className="block text-sm font-semibold"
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
                      Use this email address next time you log in.
                    </p>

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
                      disabled={formDisabled || !profileChanged}
                      label="Save profile"
                    />
                  </div>

                </form>

              </Panel>

              <Panel
                icon={SettingsIcon}
                title="Workspace preferences"
                description="Your personal defaults, saved with your account."
              >

                <form
                  onSubmit={savePreferences}
                  className="space-y-5"
                >

                  <div className="space-y-1.5">

                    <label
                      htmlFor="default-duration"
                      className="flex items-center gap-2 text-sm font-semibold"
                    >
                      <Clock
                        size={16}
                        className="text-muted"
                        aria-hidden="true"
                      />
                      Default debate duration
                    </label>

                    <div className="relative">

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
                        className={`${inputClass} pr-28`}
                      />

                      <span className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 text-xs text-muted">
                        minutes
                      </span>

                    </div>

                    <p className="text-xs text-muted">
                      Prefills the duration when you create a new debate.
                    </p>

                  </div>

                  <div className="space-y-1.5">

                    <label
                      htmlFor="notification-refresh"
                      className="flex items-center gap-2 text-sm font-semibold"
                    >
                      <Bell
                        size={16}
                        className="text-muted"
                        aria-hidden="true"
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
                        <option key={seconds} value={seconds}>
                          Every {seconds} seconds
                        </option>
                      ))}

                    </select>

                    <p className="text-xs text-muted">
                      Controls automatic notification checks while the app is open.
                    </p>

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

              </Panel>

            </div>

            <div className="space-y-6">

              <Panel
                icon={LockKeyhole}
                title="Change password"
                description="Verify your current password to update your login credentials."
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

                  <p className="text-xs leading-5 text-muted">
                    Use at least 12 characters and no more than 72 UTF-8 bytes. Changing your password signs out all existing admin sessions.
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

              </Panel>

              <Panel
                icon={ShieldCheck}
                title="Account security"
                description="End sessions on shared or lost devices."
              >

                <form
                  onSubmit={revokeSessions}
                  className="space-y-3"
                >

                  <PasswordField
                    label="Current password"
                    value={revokePassword}
                    onChange={setRevokePassword}
                    current
                    disabled={formDisabled}
                  />

                  <button
                    type="submit"
                    disabled={formDisabled || !revokePassword}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-danger hover:bg-red-50 disabled:opacity-50"
                  >

                    {busy === "revoke" ? (
                      <LoaderCircle
                        size={16}
                        className="animate-spin"
                      />
                    ) : (
                      <ShieldCheck size={16} aria-hidden="true" />
                    )}

                    Sign out all devices

                  </button>

                  <p className="text-xs leading-5 text-muted">
                    This also signs you out of your current session.
                  </p>

                </form>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">

                  <div>

                    <p className="text-sm font-semibold">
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
                      <LogOut size={16} aria-hidden="true" />
                    )}

                    Logout

                  </button>

                </div>

              </Panel>

            </div>

          </div>

        </>

      )}

           {/* Appearance Settings */}
      <AppearanceSettings />

      {/* Install PWA App */}
      <InstallApp />

    </div>
  );
}