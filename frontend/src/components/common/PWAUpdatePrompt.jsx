import { useState } from "react";
import { RefreshCw, LoaderCircle } from "lucide-react";

import { useRegisterSW } from "virtual:pwa-register/react";

export default function PWAUpdatePrompt() {
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,

    onRegisterError(error) {
      console.error("PWA registration failed:", error);
    },
  });

  const handleUpdate = async () => {
    try {
      setUpdating(true);
      setError("");

      await updateServiceWorker(true);
    } catch {
      setError("Unable to update the app. Please try again.");
      setUpdating(false);
    }
  };

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-[200] w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-2xl"
    >

      <div className="flex items-start gap-3">

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <RefreshCw size={22} />
        </div>

        <div className="min-w-0">

          <h3 className="text-sm font-bold">
            New Version Available
          </h3>

          <p className="mt-1 text-xs leading-relaxed text-muted">
            A new version of RP DebateHub is ready.
            Save your current work before updating.
          </p>

        </div>

      </div>

      {error && (
        <p className="mt-3 text-xs text-danger">
          {error}
        </p>
      )}

      <div className="mt-5 grid grid-cols-2 gap-2">

        <button
          type="button"
          disabled={updating}
          onClick={() => setNeedRefresh(false)}
          className="rounded-xl border border-border px-4 py-2.5 text-xs font-semibold hover:bg-background"
        >
          Later
        </button>

        <button
          type="button"
          disabled={updating}
          onClick={handleUpdate}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >

          {updating && (
            <LoaderCircle
              size={16}
              className="animate-spin"
            />
          )}

          {updating ? "Updating..." : "Update Now"}

        </button>

      </div>

    </div>
  );
}