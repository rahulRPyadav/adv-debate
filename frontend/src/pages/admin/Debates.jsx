
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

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

import DebateModal from "../../components/admin/DebateModal";
import DebateCard from "../../components/admin/DebateCard";

import {
  getDebates,
  updateDebateStatus,
} from "../../services/debateService";

// ==========================================
// COMPACT STAT CARD
// ==========================================

function DebateStat({
  title,
  value,
  icon: Icon,
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface p-3 sm:p-4">

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary sm:h-10 sm:w-10">

        <Icon size={20} />

      </div>

      <div className="min-w-0">

        <p className="text-[11px] font-medium text-muted sm:text-xs">
          {title}
        </p>

        <p className="mt-0.5 text-xl font-bold tracking-tight text-heading sm:text-2xl">
          {value}
        </p>

      </div>

    </div>
  );
}

// ==========================================
// MAIN DEBATES PAGE
// ==========================================

export default function Debates() {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const location = useLocation();
  const navigate = useNavigate();

  const focusId =
    searchParams.get("focus") || "";

  const globalQuery =
    searchParams.get("q") || "";

  const [debates, setDebates] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [search, setSearch] =
    useState(globalQuery);

  const [status, setStatus] =
    useState("all");

  const [modal, setModal] =
    useState(null);

  const [updatingId, setUpdatingId] =
    useState(null);

  const updatingRef = useRef(false);

  const requestRef = useRef(0);

  // ==========================================
  // TOPIC LIBRARY INTEGRATION
  // ==========================================

  useEffect(() => {
    const draft = location.state?.topicDraft;

    if (
      !draft ||
      typeof draft.title !== "string"
    ) {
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

    const params =
      new URLSearchParams(searchParams);

    params.delete("focus");
    params.delete("q");

    setSearchParams(params, {
      replace: true,
    });
  };

  const clearSelection = () => {
    setSearch("");

    setStatus("all");

    clearGlobalFocus();
  };

  // ==========================================
  // FETCH DEBATES
  // ==========================================

  const fetchDebates = useCallback(async () => {
    const requestId = ++requestRef.current;

    try {

      setLoading(true);
      setError("");

      const response = await getDebates();

      if (requestId !== requestRef.current) {
        return;
      }

      setDebates(response.debates || []);

    } catch (error) {

      if (requestId !== requestRef.current) {
        return;
      }

      const message =
        error.response?.data?.message ||
        "Unable to load debates";

      setError(message);

      toast.error(message);

    } finally {

      if (requestId === requestRef.current) {
        setLoading(false);
      }

    }
  }, []);

  useEffect(() => {
    fetchDebates();

    return () => {
      requestRef.current += 1;
    };
  }, [fetchDebates]);

  // ==========================================
  // SCROLL TO SELECTED DEBATE
  // ==========================================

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

    return () =>
      cancelAnimationFrame(frame);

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
    },
    {
      title: "Upcoming",
      value: upcoming,
      icon: CalendarDays,
    },
    {
      title: "Ongoing",
      value: ongoing,
      icon: Clock,
    },
    {
      title: "Completed",
      value: completed,
      icon: CircleCheck,
    },
  ];

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const query = search.trim().toLowerCase();

  const filteredDebates = debates.filter(
    (debate) => {

      if (focusId) {
        return String(debate._id) === focusId;
      }

      const matchesSearch =
        String(debate.topic || "")
          .toLowerCase()
          .includes(query) ||
        String(debate.description || "")
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        status === "all" ||
        debate.status === status;

      return matchesSearch && matchesStatus;

    }
  );

  // ==========================================
  // UPDATE DEBATE STATUS
  // ==========================================

  const handleStatusChange = async (
    debate,
    newStatus
  ) => {
    if (updatingRef.current) return;

    const actionLabels = {
      ongoing: "start",
      completed: "complete",
      cancelled: "cancel",
    };

    if (!actionLabels[newStatus]) return;

    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabels[newStatus]} this debate?`
    );

    if (!confirmed) return;

    updatingRef.current = true;

    try {

      setUpdatingId(debate._id);

      const response =
        await updateDebateStatus(
          debate._id,
          newStatus
        );

      toast.success(
        response.message ||
          "Debate updated successfully"
      );

      await fetchDebates();

    } catch (error) {

      toast.error(
        error.response?.data?.message ||
          "Unable to update debate status"
      );

    } finally {

      updatingRef.current = false;

      setUpdatingId(null);

    }
  };

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="w-full min-w-0 space-y-4">

      {/* Compact Header */}
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

        <div className="min-w-0">

          <h1 className="text-xl font-bold tracking-tight text-heading sm:text-2xl">
            Manage Debates
          </h1>

          <p className="mt-1 text-xs text-muted sm:text-sm">
            Create, schedule and manage daily debates.
          </p>

        </div>

        <button
          type="button"
          disabled={Boolean(updatingId)}
          onClick={() =>
            setModal({ mode: "create" })
          }
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50"
        >

          <Plus size={18} />

          Create Debate

        </button>

      </header>

      {/* Compact Statistics */}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        {stats.map((stat) => (

          <DebateStat
            key={stat.title}
            {...stat}
            value={
              loading || error
                ? "—"
                : stat.value
            }
          />

        ))}

      </section>

      {/* Search and Filter Toolbar */}
      <section className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:items-center">

        {/* Search */}
        <div className="relative min-w-0 flex-1">

          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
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
            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-heading outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
          />

        </div>

        <div className="flex items-center gap-2">

          {/* Status Filter */}
          <select
            aria-label="Filter debate status"
            value={status}
            onChange={(event) => {

              setStatus(event.target.value);

              clearGlobalFocus();

            }}
            className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm text-heading outline-none focus:border-primary sm:flex-none"
          >

            <option value="all">
              All Status
            </option>

            <option value="upcoming">
              Upcoming
            </option>

            <option value="ongoing">
              Ongoing
            </option>

            <option value="completed">
              Completed
            </option>

            <option value="cancelled">
              Cancelled
            </option>

          </select>

          {/* Refresh */}
          <button
            type="button"
            disabled={
              loading || Boolean(updatingId)
            }
            onClick={fetchDebates}
            title="Refresh debates"
            aria-label="Refresh debates"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-muted transition hover:bg-background hover:text-primary disabled:opacity-50"
          >

            <RefreshCw
              size={17}
              className={
                loading ? "animate-spin" : ""
              }
            />

          </button>

        </div>

      </section>

      {/* Global Search Selection */}
      {focusId && (

        <section className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary-soft px-3.5 py-2.5">

          <p className="text-xs font-medium text-primary">
            Showing selected debate
          </p>

          <button
            type="button"
            onClick={clearSelection}
            className="flex items-center gap-1.5 text-xs font-semibold text-primary"
          >

            <X size={15} />

            Clear selection

          </button>

        </section>

      )}

      {/* Loading State */}
      {loading ? (

        <div
          role="status"
          className="flex min-h-48 flex-col items-center justify-center gap-2.5 rounded-2xl border border-border bg-surface"
        >

          <LoaderCircle
            size={27}
            className="animate-spin text-primary"
          />

          <p className="text-sm text-muted">
            Loading debates...
          </p>

        </div>

      ) : error ? (

        /* Error State */
        <div
          role="alert"
          className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-5 text-center"
        >

          <AlertCircle
            size={28}
            className="text-danger"
          />

          <p className="text-sm text-danger">
            {error}
          </p>

          <button
            type="button"
            onClick={fetchDebates}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Try Again
          </button>

        </div>

      ) : filteredDebates.length === 0 ? (

        /* Empty State */
        <div className="flex min-h-52 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-surface p-5 text-center">

          <div className="rounded-xl bg-primary-soft p-3 text-primary">

            <Inbox size={27} />

          </div>

          <h3 className="text-sm font-semibold text-heading">
            No debates found
          </h3>

          <p className="text-xs text-muted">

            {debates.length === 0
              ? "Create your first debate to get started."
              : "Try changing your search or filters."}

          </p>

          {debates.length > 0 && (

            <button
              type="button"
              onClick={clearSelection}
              className="mt-2 text-xs font-semibold text-primary hover:underline"
            >
              Clear filters
            </button>

          )}

          {debates.length === 0 && (

            <button
              type="button"
              onClick={() =>
                setModal({ mode: "create" })
              }
              className="mt-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
            >
              Create Debate
            </button>

          )}

        </div>

      ) : (

        /* Compact Debate List */
        <section className="space-y-2.5">

          <div className="flex items-center justify-between px-1">

            <h2 className="text-sm font-semibold text-heading">
              Debate Records
            </h2>

            <p className="text-xs text-muted">

              {filteredDebates.length} of {debates.length} debates

            </p>

          </div>

          {filteredDebates.map((debate) => (

            <div
              key={debate._id}
              id={`debate-${debate._id}`}
              className={`min-w-0 scroll-mt-24 rounded-xl ${
                String(debate._id) === focusId
                  ? "ring-2 ring-primary"
                  : ""
              }`}
            >

              <DebateCard
                debate={debate}
                updating={
                  updatingId === debate._id
                }
                actionsDisabled={
                  Boolean(updatingId)
                }
                onEdit={(selectedDebate) =>
                  setModal({
                    mode: "edit",
                    debate: selectedDebate,
                  })
                }
                onStatusChange={
                  handleStatusChange
                }
              />

            </div>

          ))}

        </section>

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
