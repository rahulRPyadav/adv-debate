import { useEffect, useState } from "react";

import {
  useSearchParams,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  MessagesSquare,
  CalendarDays,
  Clock,
  CircleCheck,
  Plus,
  Search,
  RefreshCw,
  LoaderCircle,
  Inbox,
  AlertCircle,
  X,
} from "lucide-react";

import toast from "react-hot-toast";

import StatCard from "../../components/admin/StatCard";
import DebateModal from "../../components/admin/DebateModal";
import DebateCard from "../../components/admin/DebateCard";

import {
  getDebates,
  updateDebateStatus,
} from "../../services/debateService";

export default function Debates() {
  const [searchParams, setSearchParams] = useSearchParams();

  const location = useLocation();
  const navigate = useNavigate();

  const focusId = searchParams.get("focus") || "";
  const globalQuery = searchParams.get("q") || "";

  const [debates, setDebates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState(globalQuery);
  const [status, setStatus] = useState("all");

  const [modal, setModal] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  // ==========================================
  // TOPIC LIBRARY INTEGRATION
  // ==========================================

  useEffect(() => {
    const draft = location.state?.topicDraft;

    if (!draft || typeof draft.title !== "string") {
      return;
    }

    setModal({
      mode: "create",
      initialTopic: {
        title: draft.title,
        description:
          typeof draft.description === "string"
            ? draft.description
            : "",
      },
    });

    navigate(
      {
        pathname: location.pathname,
        search: location.search,
        hash: location.hash,
      },
      {
        replace: true,
        state: null,
      }
    );
  }, [
    location.state,
    location.pathname,
    location.search,
    location.hash,
    navigate,
  ]);

  // ==========================================
  // GLOBAL SEARCH INTEGRATION
  // ==========================================

  useEffect(() => {
    if (focusId || globalQuery) {
      setSearch(globalQuery);
      setStatus("all");
    }
  }, [focusId, globalQuery]);

  const clearGlobalFocus = () => {
    if (!focusId && !globalQuery) return;

    const params = new URLSearchParams(searchParams);

    params.delete("focus");
    params.delete("q");

    setSearchParams(params, { replace: true });
  };

  const clearSelection = () => {
    setSearch("");
    setStatus("all");
    clearGlobalFocus();
  };

  // ==========================================
  // FETCH DEBATES
  // ==========================================

  const fetchDebates = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getDebates();

      setDebates(response.debates || []);
    } catch (error) {
      const message =
        error.response?.data?.message ||
        "Unable to load debates";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDebates();
  }, []);

  // Scroll to selected debate
  useEffect(() => {
    if (!focusId || loading || error) return;

    const frame = requestAnimationFrame(() => {
      document
        .getElementById(`debate-${focusId}`)
        ?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
    });

    return () => cancelAnimationFrame(frame);
  }, [focusId, loading, error, debates]);

  // ==========================================
  // STATISTICS
  // ==========================================

  const upcoming = debates.filter(
    (debate) => debate.status === "upcoming"
  ).length;

  const ongoing = debates.filter(
    (debate) => debate.status === "ongoing"
  ).length;

  const completed = debates.filter(
    (debate) => debate.status === "completed"
  ).length;

  const stats = [
    {
      title: "Total Debates",
      value: debates.length,
      icon: MessagesSquare,
      description: "All debate records",
    },
    {
      title: "Upcoming",
      value: upcoming,
      icon: CalendarDays,
      description: "Scheduled debates",
    },
    {
      title: "Ongoing",
      value: ongoing,
      icon: Clock,
      description: "Currently running",
    },
    {
      title: "Completed",
      value: completed,
      icon: CircleCheck,
      description: "Finished debates",
    },
  ];

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredDebates = debates.filter((debate) => {
    if (focusId) {
      return String(debate._id) === focusId;
    }

    const query = search.trim().toLowerCase();

    const matchesSearch =
      debate.topic.toLowerCase().includes(query) ||
      (debate.description || "")
        .toLowerCase()
        .includes(query);

    const matchesStatus =
      status === "all" || debate.status === status;

    return matchesSearch && matchesStatus;
  });

  // ==========================================
  // UPDATE DEBATE STATUS
  // ==========================================

  const handleStatusChange = async (debate, newStatus) => {
    if (updatingId) return;

    const actionLabels = {
      ongoing: "start",
      completed: "complete",
      cancelled: "cancel",
    };

    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabels[newStatus]} this debate?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(debate._id);

      const response = await updateDebateStatus(
        debate._id,
        newStatus
      );

      toast.success(response.message);

      await fetchDebates();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to update debate status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-7">

      {/* Page Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Manage Debates
          </h1>

          <p className="mt-2 text-sm text-muted">
            Create, schedule and manage daily debates.
          </p>

        </div>

        <button
          onClick={() => setModal({ mode: "create" })}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          <Plus size={19} />
          Create Debate
        </button>

      </section>

      {/* Statistics */}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-5">

        {stats.map((stat) => (

          <StatCard
            key={stat.title}
            {...stat}
            value={loading || error ? "—" : stat.value}
          />

        ))}

      </section>

      {/* Search and Filters */}
      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row">

        <div className="relative flex-1">

          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            type="search"
            aria-label="Search debates"
            placeholder="Search debate topics..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              clearGlobalFocus();
            }}
            className="w-full rounded-xl border border-border bg-surface py-3 pl-11 pr-4 text-sm outline-none focus:border-primary"
          />

        </div>

        <select
          aria-label="Filter debate status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            clearGlobalFocus();
          }}
          className="rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary"
        >
          <option value="all">All Status</option>
          <option value="upcoming">Upcoming</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <button
          onClick={fetchDebates}
          disabled={loading}
          aria-label="Refresh debates"
          className="flex items-center justify-center rounded-xl border border-border p-3 text-muted hover:bg-background"
        >
          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />
        </button>

      </section>

      {/* Global Search Selection */}
      {focusId && (

        <section className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/10 px-5 py-3">

          <p className="text-xs font-semibold text-primary">
            Showing selected debate
          </p>

          <button
            type="button"
            onClick={clearSelection}
            className="flex items-center gap-1.5 text-xs font-semibold text-primary"
          >
            <X size={16} />
            Clear selection
          </button>

        </section>

      )}

      {/* Debate Records */}
      {loading ? (

        <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface">

          <LoaderCircle
            size={32}
            className="animate-spin text-primary"
          />

          <p className="text-sm text-muted">
            Loading debates...
          </p>

        </div>

      ) : error ? (

        <div className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface p-6 text-center">

          <AlertCircle
            size={35}
            className="text-danger"
          />

          <p className="text-sm text-danger">
            {error}
          </p>

          <button
            onClick={fetchDebates}
            className="rounded-xl bg-primary px-5 py-3 text-sm text-white"
          >
            Try Again
          </button>

        </div>

      ) : filteredDebates.length === 0 ? (

        <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-border bg-surface p-6 text-center">

          <div className="mb-4 rounded-2xl bg-background p-5">

            <Inbox size={36} className="text-muted" />

          </div>

          <h3 className="text-lg font-semibold">
            No debates found
          </h3>

          <p className="mt-2 text-sm text-muted">
            {debates.length === 0
              ? "Create your first debate to get started."
              : "Try changing your search or filters."}
          </p>

          {debates.length === 0 && (

            <button
              onClick={() => setModal({ mode: "create" })}
              className="mt-5 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-white"
            >
              Create Debate
            </button>

          )}

        </div>

      ) : (

        <section className="grid items-start gap-5 xl:grid-cols-2">

          {filteredDebates.map((debate) => (

            <div
              key={debate._id}
              id={`debate-${debate._id}`}
              className={`min-w-0 rounded-2xl ${
                String(debate._id) === focusId
                  ? "ring-2 ring-primary"
                  : ""
              }`}
            >

              <DebateCard
                debate={debate}
                updating={updatingId === debate._id}
                onEdit={(selectedDebate) =>
                  setModal({
                    mode: "edit",
                    debate: selectedDebate,
                  })
                }
                onStatusChange={handleStatusChange}
              />

            </div>

          ))}

        </section>

      )}

      {!loading && !error && (

        <p className="text-xs text-muted">
          Showing {filteredDebates.length} of{" "}
          {debates.length} debates
        </p>

      )}

      {/* Create/Edit Modal */}
      {modal && (

        <DebateModal
          debate={modal.debate}
          initialTopic={modal.initialTopic}
          onClose={() => setModal(null)}
          onSuccess={fetchDebates}
        />

      )}

    </div>
  );
}