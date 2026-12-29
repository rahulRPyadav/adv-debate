import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  BookOpen,
  Plus,
  Search,
  Pencil,
  Archive,
  ArchiveRestore,
  ArrowRight,
  RefreshCw,
  LoaderCircle,
  Inbox,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import toast from "react-hot-toast";

import DebateTopicModal from "../../components/admin/DebateTopicModal";

import {
  getTopics,
  archiveTopic,
} from "../../services/debateTopicService";

import {
  topicCategories,
  topicDifficulties,
  formatTopicLabel,
} from "../../utils/debateTopicUtils";

const difficultyStyles = {
  beginner: "bg-green-50 text-green-700",
  intermediate: "bg-orange-50 text-orange-700",
  advanced: "bg-red-50 text-red-700",
};

const selectClass =
  "rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary";

export default function TopicLibrary() {
  const navigate = useNavigate();

  const [topics, setTopics] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [status, setStatus] = useState("active");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    pages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [modal, setModal] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const refresh = () => {
    setReloadKey((previous) => previous + 1);
  };

  // Load topics with search and filters
  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    const timer = setTimeout(async () => {
      try {
        const response = await getTopics(
          {
            q: search.trim(),
            category,
            difficulty,
            status,
            page,
            limit: 12,
          },
          controller.signal
        );

        if (controller.signal.aborted) return;

        const totalPages =
          response.pagination?.pages || 0;

        if (page > Math.max(totalPages, 1)) {
          setPage(Math.max(totalPages, 1));
          return;
        }

        setTopics(response.topics || []);
        setPagination(
          response.pagination || {
            total: 0,
            pages: 0,
          }
        );

      } catch (error) {
        if (!controller.signal.aborted) {
          setError(
            error.response?.data?.message ||
              "Unable to load topics"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };

  }, [
    search,
    category,
    difficulty,
    status,
    page,
    reloadKey,
  ]);

  // Archive / Restore
  const handleArchive = async (topic) => {
    if (busyId !== null) return;

    const action = topic.isArchived
      ? "restore"
      : "archive";

    if (
      !window.confirm(
        `Are you sure you want to ${action} this topic?`
      )
    ) return;

    try {
      setBusyId(topic._id);

      const response = await archiveTopic(
        topic._id,
        !topic.isArchived
      );

      toast.success(response.message);
      refresh();

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to update topic"
      );
    } finally {
      setBusyId(null);
    }
  };

  // Use a saved topic
  const handleUseTopic = (topic) => {
    navigate("/admin/debates", {
      state: {
        topicDraft: {
          title: topic.title,
          description: topic.description,
        },
      },
    });
  };

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Topic Library
          </h1>

          <p className="mt-2 text-sm text-muted">
            Organize and reuse your debate topics.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModal({ topic: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          <Plus size={19} />
          Add Topic
        </button>

      </section>

      {/* Search and Filters */}
      <section className="grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto_auto]">

        <div className="relative min-w-0">

          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            type="search"
            aria-label="Search topics"
            value={search}
            maxLength={100}
            placeholder="Search debate topics..."
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-border bg-surface py-3 pl-10 pr-4 text-sm outline-none focus:border-primary"
          />

        </div>

        {/* Category */}
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(event) => {
            setCategory(event.target.value);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="all">All Categories</option>

          {topicCategories.map((item) => (
            <option key={item} value={item}>
              {formatTopicLabel(item)}
            </option>
          ))}
        </select>

        {/* Difficulty */}
        <select
          aria-label="Filter by difficulty"
          value={difficulty}
          onChange={(event) => {
            setDifficulty(event.target.value);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="all">All Difficulties</option>

          {topicDifficulties.map((item) => (
            <option key={item} value={item}>
              {formatTopicLabel(item)}
            </option>
          ))}
        </select>

        {/* Status */}
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className={selectClass}
        >
          <option value="active">Active Topics</option>
          <option value="archived">Archived Topics</option>
          <option value="all">All Topics</option>
        </select>

        <button
          type="button"
          disabled={loading}
          onClick={refresh}
          aria-label="Refresh topics"
          className="flex items-center justify-center rounded-xl border border-border p-3 text-muted hover:bg-background"
        >
          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />
        </button>

      </section>

      {/* Topics */}
      {loading ? (

        <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface">

          <LoaderCircle
            size={32}
            className="animate-spin text-primary"
          />

          <p className="text-sm text-muted">
            Loading topics...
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
            type="button"
            onClick={refresh}
            className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white"
          >
            Try Again
          </button>

        </div>

      ) : topics.length === 0 ? (

        <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-6 text-center">

          <div className="rounded-2xl bg-background p-5">
            <Inbox size={35} className="text-muted" />
          </div>

          <h3 className="font-semibold">
            No Topics Found
          </h3>

          <p className="text-sm text-muted">
            Add a topic or change your filters.
          </p>

          <button
            type="button"
            onClick={() => setModal({ topic: null })}
            className="mt-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white"
          >
            Add Topic
          </button>

        </div>

      ) : (

        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">

          {topics.map((topic) => (
            <article
              key={topic._id}
              className="flex min-w-0 flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm"
            >

              <div className="flex items-start gap-3">

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <BookOpen size={22} />
                </div>

                <div className="min-w-0 flex-1">

                  <h3 className="break-words text-sm font-bold">
                    {topic.title}
                  </h3>

                  <div className="mt-2 flex flex-wrap gap-2">

                    <span className="rounded-lg bg-background px-2 py-1 text-xs capitalize text-muted">
                      {topic.category}
                    </span>

                    <span
                      className={`rounded-lg px-2 py-1 text-xs capitalize ${
                        difficultyStyles[topic.difficulty] ||
                        "bg-background text-muted"
                      }`}
                    >
                      {topic.difficulty}
                    </span>

                    {topic.isArchived && (
                      <span className="rounded-lg bg-background px-2 py-1 text-xs text-muted">
                        Archived
                      </span>
                    )}

                  </div>

                </div>

              </div>

              <p className="mt-4 flex-1 line-clamp-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
                {topic.description ||
                  "No description provided."}
              </p>

              {/* Topic Actions */}
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">

                <button
                  type="button"
                  title="Edit topic"
                  aria-label={`Edit ${topic.title}`}
                  onClick={() => setModal({ topic })}
                  className="rounded-lg border border-border p-2.5 text-muted hover:text-primary"
                >
                  <Pencil size={17} />
                </button>

                <button
                  type="button"
                  title={topic.isArchived ? "Restore" : "Archive"}
                  aria-label={
                    `${topic.isArchived ? "Restore" : "Archive"} ${topic.title}`
                  }
                  disabled={busyId !== null}
                  onClick={() => handleArchive(topic)}
                  className="rounded-lg border border-border p-2.5 text-muted hover:text-primary disabled:opacity-50"
                >

                  {busyId === topic._id ? (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  ) : topic.isArchived ? (
                    <ArchiveRestore size={17} />
                  ) : (
                    <Archive size={17} />
                  )}

                </button>

                {!topic.isArchived && (
                  <button
                    type="button"
                    onClick={() => handleUseTopic(topic)}
                    className="ml-auto flex items-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover"
                  >
                    Use Topic
                    <ArrowRight size={15} />
                  </button>
                )}

              </div>

            </article>
          ))}

        </div>

      )}

      {/* Pagination */}
      {!loading && !error && pagination.total > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">

          <p className="text-xs text-muted">
            {pagination.total} topics · Page {page} of{" "}
            {pagination.pages}
          </p>

          <div className="flex items-center gap-2">

            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((previous) => previous - 1)}
              aria-label="Previous page"
              className="rounded-lg border border-border p-2 text-muted disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              disabled={page >= pagination.pages}
              onClick={() => setPage((previous) => previous + 1)}
              aria-label="Next page"
              className="rounded-lg border border-border p-2 text-muted disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>

          </div>

        </section>
      )}

      {/* Topic Modal */}
      {modal && (
        <DebateTopicModal
          topic={modal.topic}
          onClose={() => setModal(null)}
          onSuccess={refresh}
        />
      )}

    </div>
  );
}