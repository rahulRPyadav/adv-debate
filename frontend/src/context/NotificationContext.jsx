import {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import toast from "react-hot-toast";
import useAuth from "../hooks/useAuth";
import { getUnreadCount } from "../services/notificationService";

export const NotificationContext = createContext(null);

// Mounted inside a protected layout: nothing is polled on the login page.
const DEFAULT_REFRESH_SECONDS = 30;

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const configuredInterval = user?.role === "admin"
    ? user.adminPreferences?.notificationRefreshSeconds
    : DEFAULT_REFRESH_SECONDS;
  const refreshSeconds = [15, 30, 60, 120].includes(configuredInterval)
    ? configuredInterval
    : DEFAULT_REFRESH_SECONDS;
  const [unreadCount, setUnreadCount] = useState(null);
  const [revision, setRevision] = useState(0);
  const [mutating, setMutating] = useState(false);
  const locked = useRef(false);

  const refresh = useCallback(() => {
    setRevision((previous) => previous + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    getUnreadCount(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setUnreadCount(Number.isFinite(data.unreadCount) ? data.unreadCount : 0);
        }
      })
      .catch(() => {
        // Keep the last known count on a transient network error.
      });

    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const interval = window.setInterval(tick, refreshSeconds * 1000);
    window.addEventListener("focus", tick);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", tick);
    };
  }, [refresh, refreshSeconds]);

  // Serialise inbox mutations across the bell and the full inbox.
  const runMutation = useCallback(async (action, successMessage) => {
    if (locked.current) return false;

    locked.current = true;
    setMutating(true);

    try {
      const data = await action();
      if (successMessage) toast.success(data.message || successMessage);
      refresh();
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update notifications");
      // Reconcile with the server even if a network request was interrupted.
      refresh();
      return false;
    } finally {
      locked.current = false;
      setMutating(false);
    }
  }, [refresh]);

  return (
    <NotificationContext.Provider
      value={{ unreadCount, revision, refresh, mutating, runMutation }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
