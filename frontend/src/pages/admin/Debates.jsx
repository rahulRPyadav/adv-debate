import { useEffect, useState } from "react";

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
  const [debates, setDebates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const [modal, setModal] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  // Fetch debates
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

  // Statistics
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

  // Search and filter
  const filteredDebates = debates.filter((debate) => {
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

  // Update status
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
      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 sm:flex-row">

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
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-border py-3 pl-11 pr-4 text-sm outline-none focus:border-primary"
          />

        </div>

        <select
          aria-label="Filter debate status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-border bg-white px-4 py-3 text-sm outline-none focus:border-primary"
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

      {/* Debate Records */}
      {loading ? (

        <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-white">

          <LoaderCircle
            size={32}
            className="animate-spin text-primary"
          />

          <p className="text-sm text-muted">
            Loading debates...
          </p>

        </div>

      ) : error ? (

        <div className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-white p-6 text-center">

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

        <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-border bg-white p-6 text-center">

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

            <DebateCard
              key={debate._id}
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
          onClose={() => setModal(null)}
          onSuccess={fetchDebates}
        />
      )}

    </div>
  );
}