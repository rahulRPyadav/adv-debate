import { useEffect, useState } from "react";

import {
  RefreshCw,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import DebateCalendar from "../../components/common/DebateCalendar";

import { getDebates } from "../../services/debateService";

export default function Calendar() {
  const [debates, setDebates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchDebates = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getDebates();

        if (!cancelled) {
          setDebates(response.debates || []);
        }

      } catch (error) {
        if (!cancelled) {
          setError(
            error.response?.data?.message ||
              "Unable to load calendar"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchDebates();

    return () => {
      cancelled = true;
    };

  }, [reloadKey]);

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Debate Calendar
          </h1>

          <p className="mt-2 text-sm text-muted">
            View and manage your scheduled debates.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => setReloadKey((previous) => previous + 1)}
          className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium hover:bg-background disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />

          Refresh
        </button>

      </section>

      {loading ? (

        <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface">

          <LoaderCircle
            size={32}
            className="animate-spin text-primary"
          />

          <p className="text-sm text-muted">
            Loading calendar...
          </p>

        </div>

      ) : error ? (

        <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-6 text-center">

          <AlertCircle
            size={32}
            className="text-danger"
          />

          <p className="text-sm text-danger">
            {error}
          </p>

          <button
            type="button"
            onClick={() => setReloadKey((previous) => previous + 1)}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white"
          >
            Try Again
          </button>

        </div>

      ) : (

        <DebateCalendar
          debates={debates}
          role="admin"
        />

      )}

    </div>
  );
}