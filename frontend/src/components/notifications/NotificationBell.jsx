import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, CheckCheck, Inbox, LoaderCircle, ArrowRight, AlertCircle } from "lucide-react";
import useNotifications from "../../hooks/useNotifications";
import useNotificationFeed from "../../hooks/useNotificationFeed";
import {
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../services/notificationService";
import NotificationItem from "./NotificationItem";

export default function NotificationBell({ role, onOpen }) {
  const [open, setOpen] = useState(false);
  const container = useRef(null);
  const trigger = useRef(null);
  const panelId = useId();
  const location = useLocation();
  const { unreadCount, refresh, mutating, runMutation } = useNotifications();
  const { data, error, loading } = useNotificationFeed({ limit: 5, enabled: open });

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;

    const closeOutside = (event) => {
      if (!container.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const toggle = () => {
    if (!open) {
      onOpen?.();
      refresh();
    }
    setOpen(!open);
  };

  const notifications = data?.notifications || [];
  const busy = mutating || loading;
  const count = unreadCount ?? data?.unreadCount ?? 0;

  return (
    <div ref={container} className="relative shrink-0">
      <button
        ref={trigger}
        type="button"
        aria-label={unreadCount === null ? "Notifications" : `Notifications, ${unreadCount} unread`}
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        onClick={toggle}
        className={`relative rounded-xl border p-2.5 focus-visible:outline-2 focus-visible:outline-primary ${open ? "border-primary bg-[#f8eee7] text-primary" : "border-border text-muted hover:bg-background"}`}
      >
        <Bell size={19} aria-hidden="true" />
        {count > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-primary px-1 text-[10px] font-bold leading-none text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {open && (
        <section
          id={panelId}
          aria-label="Recent notifications"
          className="fixed left-3 right-3 top-[76px] z-40 overflow-hidden rounded-2xl border border-border bg-white shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[380px]"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4">
            <div>
              <h2 className="text-base font-bold">Notifications</h2>
              <p className="mt-0.5 text-xs text-muted">
                {unreadCount === null && !data ? "Recent activity" : `${count} unread`}
              </p>
            </div>
            <button
              type="button"
              title="Mark all as read"
              aria-label="Mark all notifications as read"
              disabled={busy || count === 0}
              onClick={() => runMutation(markAllNotificationsAsRead, "Marked all as read")}
              className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-primary hover:bg-[#f8eee7] disabled:opacity-40"
            >
              <CheckCheck size={16} aria-hidden="true" />
              Read all
            </button>
          </div>

          <div className="overflow-y-auto" style={{ maxHeight: "min(420px, max(50px, calc(100dvh - 235px)))" }}>
            {error && (
              <div role="alert" className="flex items-center gap-2 bg-red-50 px-4 py-3 text-xs text-danger">
                <AlertCircle size={16} className="shrink-0" />
                <span className="flex-1">{error}</span>
                <button onClick={refresh} type="button" className="font-bold underline">Retry</button>
              </div>
            )}
            {loading && !data ? (
              <div className="flex justify-center py-10" role="status" aria-label="Loading notifications">
                <LoaderCircle size={24} className="animate-spin text-primary" />
              </div>
            ) : notifications.length ? (
              notifications.map((notification) => (
                <NotificationItem
                  key={notification._id}
                  notification={notification}
                  compact
                  disabled={busy}
                  onRead={(id) => runMutation(() => markNotificationAsRead(id))}
                />
              ))
            ) : !error ? (
              <div className="px-4 py-10 text-center">
                <Inbox size={28} className="mx-auto mb-3 text-muted" aria-hidden="true" />
                <p className="text-sm font-semibold">You're all caught up</p>
                <p className="mt-1 text-xs text-muted">New updates will appear here.</p>
              </div>
            ) : null}
          </div>

          <Link
            to={`/${role}/notifications`}
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-2 border-t border-border px-4 py-3.5 text-sm font-semibold text-primary hover:bg-[#f8eee7]"
          >
            View all notifications
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      )}
    </div>
  );
}
