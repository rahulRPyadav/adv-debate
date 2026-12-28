import { useEffect, useState } from "react";
import {
  Bell,
  Megaphone,
  CheckCheck,
  Trash2,
  RefreshCw,
  Inbox,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import useAuth from "../../hooks/useAuth";
import useNotifications from "../../hooks/useNotifications";
import useNotificationFeed from "../../hooks/useNotificationFeed";
import {
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearReadNotifications,
} from "../../services/notificationService";
import NotificationItem from "../../components/notifications/NotificationItem";
import AnnouncementComposer from "../../components/notifications/AnnouncementComposer";

const filters = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "read", label: "Read" },
];

export default function Notifications() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { unreadCount, refresh, mutating, runMutation } = useNotifications();
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [composing, setComposing] = useState(false);
  const { data, error, loading } = useNotificationFeed({ filter, page, limit: 20 });

  const notifications = data?.notifications || [];
  const pagination = data?.pagination;
  const totalPages = Math.max(pagination?.totalPages || 1, 1);
  const count = unreadCount ?? data?.unreadCount ?? null;
  const busy = mutating || loading;

  // If deletion (or a filter-changing read action) empties a page, return to a valid page.
  useEffect(() => {
    if (!loading && pagination && page > totalPages) setPage(totalPages);
  }, [loading, pagination, page, totalPages]);

  const changeFilter = (next) => {
    setFilter(next);
    setPage(1);
  };

  const deleteOne = (id) => {
    if (!window.confirm("Delete this notification?")) return;
    runMutation(() => deleteNotification(id), "Notification deleted");
  };

  const clearRead = () => {
    if (!window.confirm("Delete all read notifications? Unread notifications will be kept.")) return;
    runMutation(clearReadNotifications, "Read notifications cleared");
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Notifications</h1>
          <p className="mt-2 text-sm text-muted">
            {isAdmin ? "Manage your inbox and share announcements with students." : "Stay up to date with your debates, teams and announcements."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            disabled={loading || mutating}
            className="flex items-center justify-center gap-2 rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-semibold hover:bg-background disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Refresh
          </button>
          {isAdmin && !composing && (
            <button
              type="button"
              onClick={() => setComposing(true)}
              className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              <Megaphone size={17} aria-hidden="true" />
              New announcement
            </button>
          )}
        </div>
      </section>

      {isAdmin && composing && (
        <AnnouncementComposer onClose={() => setComposing(false)} />
      )}

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm" aria-label="Notification inbox">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f8eee7] text-primary">
              <Bell size={21} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-bold">Your inbox</h2>
              <p className="mt-0.5 text-sm text-muted" aria-live="polite">
                {count === null ? "Loading unread count..." : `${count} unread notification${count === 1 ? "" : "s"}`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || count === null || count === 0}
              onClick={() => runMutation(markAllNotificationsAsRead, "All marked as read")}
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-background disabled:opacity-40"
            >
              <CheckCheck size={16} className="text-primary" aria-hidden="true" />
              Mark all as read
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={clearRead}
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted hover:bg-red-50 hover:text-danger disabled:opacity-40"
            >
              <Trash2 size={15} aria-hidden="true" />
              Clear read
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 border-b border-border px-3 pt-2 sm:px-6" role="group" aria-label="Filter notifications">
          {filters.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={filter === item.id}
              onClick={() => changeFilter(item.id)}
              className={`flex items-center gap-1.5 border-b-2 px-3 py-3 text-sm font-semibold transition-colors sm:px-4 ${filter === item.id ? "border-primary text-primary" : "border-transparent text-muted hover:text-heading"}`}
            >
              {item.label}
              {item.id === "unread" && count !== null && count > 0 && (
                <span className="rounded-full bg-[#f8eee7] px-2 py-0.5 text-[11px] text-primary">{count > 99 ? "99+" : count}</span>
              )}
            </button>
          ))}
        </div>

        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-2 border-b border-red-100 bg-red-50 px-4 py-3 text-sm text-danger sm:px-6">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={refresh} className="font-semibold underline">Try again</button>
          </div>
        )}

        <div aria-busy={loading}>
          {loading && !data ? (
            <div className="flex min-h-52 items-center justify-center gap-2 text-sm text-muted" role="status">
              <LoaderCircle size={24} className="animate-spin text-primary" />
              Loading notifications...
            </div>
          ) : notifications.length ? (
            notifications.map((notification) => (
              <NotificationItem
                key={notification._id}
                notification={notification}
                disabled={busy}
                onRead={(id) => runMutation(() => markNotificationAsRead(id))}
                onDelete={deleteOne}
              />
            ))
          ) : !error ? (
            <div className="flex min-h-60 flex-col items-center justify-center px-5 py-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-background text-muted">
                <Inbox size={27} aria-hidden="true" />
              </div>
              <h3 className="font-semibold">
                {filter === "unread" ? "You're all caught up" : filter === "read" ? "No read notifications" : "No notifications yet"}
              </h3>
              <p className="mt-2 max-w-sm text-sm text-muted">
                {filter === "unread"
                  ? "There are no unread messages in your inbox."
                  : filter === "read"
                    ? "Notifications you mark as read will appear here."
                    : "New updates and announcements will appear here."}
              </p>
            </div>
          ) : null}
        </div>

        {pagination && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-4 sm:px-6">
            <p className="text-xs text-muted">
              {pagination.total} notification{pagination.total === 1 ? "" : "s"} · Page {Math.min(page, totalPages)} of {totalPages}
            </p>
            {totalPages > 1 && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((previous) => Math.max(1, previous - 1))}
                  disabled={busy || page <= 1}
                  aria-label="Previous notification page"
                  className="rounded-lg border border-border p-2 hover:bg-background disabled:opacity-40"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((previous) => Math.min(totalPages, previous + 1))}
                  disabled={busy || !pagination.hasNextPage}
                  aria-label="Next notification page"
                  className="rounded-lg border border-border p-2 hover:bg-background disabled:opacity-40"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
