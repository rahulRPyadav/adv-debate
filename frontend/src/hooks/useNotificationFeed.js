import { useEffect, useState } from "react";
import useNotifications from "./useNotifications";
import { getNotifications } from "../services/notificationService";

export default function useNotificationFeed({
  filter = "all",
  page = 1,
  limit = 20,
  enabled = true,
} = {}) {
  const { revision } = useNotifications();
  const key = `${filter}:${page}:${limit}`;
  const [state, setState] = useState({
    key: "",
    revision: -1,
    data: null,
    error: "",
    loading: false,
  });

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();

    setState((previous) => ({
      key,
      revision,
      data: previous.key === key ? previous.data : null,
      error: "",
      loading: true,
    }));

    getNotifications({ filter, page, limit, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ key, revision, data, error: "", loading: false });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState((previous) => ({
          key,
          revision,
          data: previous.key === key ? previous.data : null,
          error: error.response?.data?.message || "Unable to load notifications",
          loading: false,
        }));
      });

    return () => controller.abort();
  }, [enabled, filter, page, limit, key, revision]);

  const current = state.key === key;

  return {
    data: current ? state.data : null,
    error: current ? state.error : "",
    loading: !current || state.loading || state.revision !== revision,
  };
}
