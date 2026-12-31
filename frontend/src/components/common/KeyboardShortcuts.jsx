
import {
  useEffect,
  useId,
  useRef,
  useSyncExternalStore,
} from "react";

import {
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  Keyboard,
  X,
} from "lucide-react";

import toast from "react-hot-toast";

const STORAGE_KEY = "rp-debatehub-keyboard-shortcuts";
const SEQUENCE_TIMEOUT = 2000;

// ==========================================
// COMMON SHORTCUTS
// ==========================================

const commonShortcuts = [
  { key: "d", label: "Dashboard", path: "dashboard" },
  { key: "b", label: "Debates", path: "debates" },
  { key: "c", label: "Calendar", path: "calendar" },
  { key: "t", label: "Teams", path: "teams" },
  { key: "a", label: "Attendance", path: "attendance" },
  { key: "r", label: "Results", path: "results" },
  { key: "n", label: "Notifications", path: "notifications" },
];

// ==========================================
// ADMIN SHORTCUTS
// ==========================================

const adminShortcuts = [
  ...commonShortcuts,
  { key: "u", label: "Students", path: "students" },
  { key: "l", label: "Topic Library", path: "topics" },
  { key: "e", label: "Evaluation", path: "evaluation" },
  { key: "y", label: "Analytics", path: "analytics" },
  { key: "o", label: "Reports", path: "reports" },
  { key: "s", label: "Settings", path: "settings" },
];

// ==========================================
// STUDENT SHORTCUTS
// ==========================================

const studentShortcuts = [
  ...commonShortcuts,
  { key: "p", label: "My Performance", path: "performance" },
  { key: "f", label: "Feedback", path: "feedback" },
  { key: "l", label: "Leaderboard", path: "leaderboard" },
  { key: "h", label: "My Achievements", path: "achievements" },
  { key: "s", label: "My Profile", path: "profile" },
];

// ==========================================
// SHARED PREFERENCE STORE
// ==========================================

const getSavedPreference = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
};

let shortcutPreference = getSavedPreference();

const listeners = new Set();

const publishPreference = (value) => {
  if (shortcutPreference === value) return;

  shortcutPreference = value;

  listeners.forEach((listener) => listener());
};

const handleStorageChange = (event) => {
  if (event.key === STORAGE_KEY || event.key === null) {
    publishPreference(getSavedPreference());
  }
};

const subscribePreference = (listener) => {
  listeners.add(listener);

  if (listeners.size === 1) {
    window.addEventListener("storage", handleStorageChange);
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      window.removeEventListener(
        "storage",
        handleStorageChange
      );
    }
  };
};

const getPreference = () => shortcutPreference;

const useShortcutPreference = () =>
  useSyncExternalStore(
    subscribePreference,
    getPreference,
    getPreference
  );

const toggleShortcuts = (value) => {
  publishPreference(value);

  try {
    localStorage.setItem(
      STORAGE_KEY,
      value ? "on" : "off"
    );

    toast.success(
      value
        ? "Keyboard shortcuts enabled"
        : "Keyboard shortcuts disabled"
    );
  } catch {
    toast.error(
      "Preference changed for this session only"
    );
  }
};

// ==========================================
// HELPERS
// ==========================================

const isTyping = (target) => {
  if (!(target instanceof Element)) return false;

  return (
    target.isContentEditable ||
    Boolean(
      target.closest(
        "input, textarea, select, [role='textbox'], [role='combobox'], [role='spinbutton'], [data-disable-shortcuts]"
      )
    )
  );
};

const hasOpenDialog = () => {
  const dialogs = document.querySelectorAll(
    "dialog[open], [role='dialog'], [role='alertdialog']"
  );

  return Array.from(dialogs).some(
    (dialog) => dialog.getClientRects().length > 0
  );
};

// ==========================================
// SHARED SHORTCUT GUIDE
// ==========================================

function ShortcutGuide({ role, embedded = false }) {
  const enabled = useShortcutPreference();

  const shortcuts =
    role === "admin"
      ? adminShortcuts
      : studentShortcuts;

  const generalShortcuts = [
    {
      label: "Global Search",
      key: "Ctrl / Cmd + K",
    },
    {
      label: "Keyboard Shortcuts",
      key: "?",
    },
    {
      label: "Close Guide",
      key: "Esc",
    },
  ];

  return (
    <div className="space-y-5 text-heading">

      {/* Enable / Disable */}

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-background p-4">

        <div>

          <p className="text-sm font-semibold text-heading">
            Enable Keyboard Shortcuts
          </p>

          <p className="mt-1 text-xs text-muted">
            Navigate the application using your keyboard.
          </p>

        </div>

        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) =>
            toggleShortcuts(event.target.checked)
          }
          className="h-5 w-5 shrink-0 accent-primary"
        />

      </label>

      {/* General Shortcuts */}

      <section>

        <h3 className="mb-3 text-sm font-semibold text-heading">
          General Shortcuts
        </h3>

        <div
          className={
            embedded
              ? "grid gap-2 md:grid-cols-3"
              : "divide-y divide-border"
          }
        >

          {generalShortcuts.map((shortcut) => (

            <div
              key={shortcut.label}
              className={`flex flex-wrap items-center justify-between gap-2 ${
                embedded
                  ? "rounded-xl border border-border bg-surface p-3"
                  : "py-3"
              }`}
            >

              <span className="text-sm text-heading">
                {shortcut.label}
              </span>

              <kbd className="rounded-lg border border-border bg-background px-2 py-1 text-xs font-medium text-heading">
                {shortcut.key}
              </kbd>

            </div>

          ))}

        </div>

      </section>

      {/* Navigation Shortcuts */}

      <section>

        <h3 className="text-sm font-semibold text-heading">
          Navigation Shortcuts
        </h3>

        <p className="mb-3 mt-1 text-xs text-muted">
          Press G, then the action key within 2 seconds.
        </p>

        <div
          className={`${
            embedded
              ? "grid gap-2 sm:grid-cols-2"
              : "divide-y divide-border"
          } ${enabled ? "" : "opacity-50"}`}
        >

          {shortcuts.map((shortcut) => (

            <div
              key={shortcut.path}
              className={`flex items-center justify-between gap-3 ${
                embedded
                  ? "rounded-xl border border-border bg-surface p-3"
                  : "py-3"
              }`}
            >

              <span className="min-w-0 text-sm text-heading">
                {shortcut.label}
              </span>

              <div className="flex shrink-0 items-center gap-1.5">

                <kbd className="min-w-7 rounded-lg border border-border bg-background px-2 py-1 text-center text-xs font-semibold text-heading">
                  G
                </kbd>

                <span className="text-xs text-muted">
                  then
                </span>

                <kbd className="min-w-7 rounded-lg border border-border bg-background px-2 py-1 text-center text-xs font-semibold text-heading">
                  {shortcut.key.toUpperCase()}
                </kbd>

              </div>

            </div>

          ))}

        </div>

      </section>

      <p className="rounded-xl bg-background p-3 text-xs leading-relaxed text-muted">
        Navigation shortcuts are paused while typing or
        when a recognized dialog is open. Global Search
        remains available separately.
      </p>

    </div>
  );
}

// ==========================================
// INLINE PROFILE SETTINGS
// ==========================================

export function KeyboardShortcutSettings({
  role = "student",
}) {
  return (
    <ShortcutGuide
      role={role}
      embedded
    />
  );
}

// ==========================================
// GLOBAL KEYBOARD SHORTCUTS CONTROLLER
// ==========================================

export default function KeyboardShortcuts({
  role,
  open,
  onOpenChange,
  onNavigate,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const titleId = useId();

  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const sequenceRef = useRef(0);

  const enabled = useShortcutPreference();

  const shortcuts =
    role === "admin"
      ? adminShortcuts
      : studentShortcuts;

  // ==========================================
  // KEYBOARD EVENT LISTENER
  // ==========================================

  useEffect(() => {

    const resetSequence = () => {
      sequenceRef.current = 0;
    };

    const handleKeyDown = (event) => {

      if (
        !enabled ||
        open ||
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isTyping(event.target) ||
        hasOpenDialog()
      ) {
        resetSequence();
        return;
      }

      if (event.key === "Escape") {
        resetSequence();
        return;
      }

      // Open shortcut guide

      if (event.key === "?") {
        event.preventDefault();

        resetSequence();

        onOpenChange(true);

        return;
      }

      if (event.shiftKey) {
        resetSequence();
        return;
      }

      const key = event.key.toLowerCase();

      // Complete navigation sequence

      if (sequenceRef.current > Date.now()) {

        const shortcut = shortcuts.find(
          (item) => item.key === key
        );

        resetSequence();

        if (shortcut) {
          event.preventDefault();

          onNavigate?.();

          const base =
            role === "admin" ? "/admin" : "/student";

          navigate(`${base}/${shortcut.path}`);

          return;
        }

      }

      // Start navigation sequence

      if (key === "g") {
        event.preventDefault();

        sequenceRef.current =
          Date.now() + SEQUENCE_TIMEOUT;

      } else {
        resetSequence();
      }

    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    document.addEventListener(
      "focusin",
      resetSequence
    );

    window.addEventListener(
      "blur",
      resetSequence
    );

    return () => {
      resetSequence();

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      document.removeEventListener(
        "focusin",
        resetSequence
      );

      window.removeEventListener(
        "blur",
        resetSequence
      );
    };

  }, [
    enabled,
    open,
    role,
    shortcuts,
    navigate,
    location.key,
    onOpenChange,
    onNavigate,
  ]);

  // ==========================================
  // DIALOG CONTROL
  // ==========================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    }

    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onOpenChange(false);
      }}
      onClose={() => {
        if (open) onOpenChange(false);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onOpenChange(false);
        }
      }}
      className="fixed left-1/2 top-1/2 m-0 max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-surface text-heading shadow-2xl backdrop:bg-black/50"
    >

      {/* Header */}

      <div className="flex items-center gap-3 border-b border-border p-5">

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">

          <Keyboard size={23} />

        </div>

        <div className="min-w-0 flex-1">

          <h2
            id={titleId}
            className="font-semibold text-heading"
          >
            Keyboard Shortcuts
          </h2>

          <p className="mt-1 text-xs text-muted">
            Navigate DebateHub faster.
          </p>

        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Close keyboard shortcuts"
          className="rounded-lg p-2 text-muted transition hover:bg-background hover:text-heading"
        >

          <X size={20} />

        </button>

      </div>

      {/* Shortcut Guide */}

      <div className="p-5">

        <ShortcutGuide role={role} />

      </div>

    </dialog>
  );
}
