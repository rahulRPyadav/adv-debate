import { useEffect, useState } from "react";

export default function useStudentData(fetcher) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetcher();

        if (!cancelled) {
          setData(response);
        }
      } catch (error) {
        if (!cancelled) {
          setError(
            error.response?.data?.message ||
              "Unable to load data"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, [fetcher, reloadKey]);

  const refresh = () => {
    setReloadKey((previous) => previous + 1);
  };

  return {
    data,
    loading,
    error,
    refresh,
  };
}