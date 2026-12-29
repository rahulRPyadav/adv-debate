import { useState } from "react";

import {
  Smartphone,
  Download,
  CircleCheck,
  LoaderCircle,
} from "lucide-react";

import { usePWA } from "../../context/PWAContext";

export default function InstallApp() {
  const {
    canInstall,
    installed,
    installing,
    installApp,
  } = usePWA();

  const [showHelp, setShowHelp] = useState(false);

  const handleInstall = async () => {
    if (!canInstall) {
      setShowHelp((previous) => !previous);
      return;
    }

    const outcome = await installApp();

    if (
      outcome === "failed" ||
      outcome === "unavailable"
    ) {
      setShowHelp(true);
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-surface p-5">

      <div className="flex items-start gap-4">

        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Smartphone size={24} />
        </div>

        <div className="min-w-0 flex-1">

          <h2 className="font-semibold">
            RP DebateHub App
          </h2>

          <p className="mt-1 text-sm text-muted">
            Install DebateHub for an app-like experience.
          </p>

        </div>

      </div>

      {installed ? (

        <div className="mt-5 flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm font-medium text-success">
          <CircleCheck size={19} />
          App already installed
        </div>

      ) : (

        <button
          type="button"
          onClick={handleInstall}
          disabled={installing}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >

          {installing ? (
            <LoaderCircle
              size={19}
              className="animate-spin"
            />
          ) : (
            <Download size={19} />
          )}

          {installing
            ? "Installing..."
            : canInstall
            ? "Install App"
            : "How to Install"}

        </button>

      )}

      {!installed && showHelp && (
        <div className="mt-4 space-y-3 rounded-xl bg-background p-4 text-sm">

          <div>
            <p className="font-semibold">Android</p>
            <p className="mt-1 text-xs text-muted">
              Open the Chrome menu and select Install App
              or Add to Home Screen, if available.
            </p>
          </div>

          <div>
            <p className="font-semibold">iPhone / iPad</p>
            <p className="mt-1 text-xs text-muted">
              Open in Safari, tap Share, then
              Add to Home Screen.
            </p>
          </div>

          <div>
            <p className="font-semibold">Desktop</p>
            <p className="mt-1 text-xs text-muted">
              Use the installation option in your browser.
            </p>
          </div>

        </div>
      )}

    </section>
  );
}