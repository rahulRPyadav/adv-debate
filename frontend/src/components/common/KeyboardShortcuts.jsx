import {
  useEffect,
  useId,
  useRef,
  useState,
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
// HELPERS
// ==========================================

const getSavedPreference = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
};

const isTyping = (target) => {
  if (!(target instanceof Element)) {
    return false;
  }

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
// KEYBOARD SHORTCUTS COMPONENT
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

  const [enabled, setEnabled] = useState(
    getSavedPreference
  );

  const shortcuts =
    role === "admin"
      ? adminShortcuts
      : studentShortcuts;

  // ========================================
  // SAVE PREFERENCE
  // ========================================

  const toggleShortcuts = (value) => {
    setEnabled(value);

    sequenceRef.current = 0;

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

  // ========================================
  // KEYBOARD EVENT LISTENER
  // ========================================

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

      // Open shortcuts guide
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

  // ========================================
  // OPEN / CLOSE DIALOG
  // ========================================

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

  // ========================================
  // SHORTCUT GUIDE
  // ========================================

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

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Keyboard size={23} />
        </div>

        <div className="min-w-0 flex-1">

          <h2
            id={titleId}
            className="font-semibold"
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
          className="rounded-lg p-2 text-muted hover:bg-background"
        >
          <X size={20} />
        </button>

      </div>

      <div className="space-y-5 p-5">

        {/* Enable / Disable */}
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-background p-4">

          <div>

            <p className="text-sm font-medium">
              Enable Keyboard Shortcuts
            </p>

            <p className="mt-1 text-xs text-muted">
              Navigation and shortcut guide keys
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

          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
            General
          </h3>

          <div className="divide-y divide-border">

            <div className="flex items-center justify-between gap-3 py-3">

              <span className="text-sm">
                Global Search
              </span>

              <kbd className="rounded-lg border border-border bg-background px-2 py-1 text-xs">
                Ctrl / Cmd + K
              </kbd>

            </div>

            <div className="flex items-center justify-between gap-3 py-3">

              <span className="text-sm">
                Keyboard Shortcuts
              </span>

              <kbd className="rounded-lg border border-border bg-background px-2 py-1 text-xs">
                ?
              </kbd>

            </div>

            <div className="flex items-center justify-between gap-3 py-3">

              <span className="text-sm">
                Close Guide
              </span>

              <kbd className="rounded-lg border border-border bg-background px-2 py-1 text-xs">
                Esc
              </kbd>

            </div>

          </div>

        </section>

        {/* Navigation Shortcuts */}
        <section>

          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
            Navigation
          </h3>

          <p className="mb-3 text-xs text-muted">
            Press G, then the action key within 2 seconds.
          </p>

          <div
            className={`divide-y divide-border ${
              enabled ? "" : "opacity-50"
            }`}
          >

            {shortcuts.map((shortcut) => (

              <div
                key={shortcut.path}
                className="flex items-center justify-between gap-3 py-3"
              >

                <span className="text-sm">
                  {shortcut.label}
                </span>

                <div className="flex shrink-0 items-center gap-1.5">

                  <kbd className="min-w-7 rounded-lg border border-border bg-background px-2 py-1 text-center text-xs font-semibold">
                    G
                  </kbd>

                  <span className="text-xs text-muted">
                    then
                  </span>

                  <kbd className="min-w-7 rounded-lg border border-border bg-background px-2 py-1 text-center text-xs font-semibold">
                    {shortcut.key.toUpperCase()}
                  </kbd>

                </div>

              </div>

            ))}

          </div>

        </section>

      </div>

      {/* Footer */}
      <div className="border-t border-border p-4 text-xs leading-relaxed text-muted">
        Navigation shortcuts are paused while typing or
        when a recognized dialog is open. Global Search
        remains available separately.
      </div>

    </dialog>
  );
}