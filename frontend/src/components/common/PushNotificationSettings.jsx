
import { useEffect, useState } from "react";
import { Bell, BellOff, LoaderCircle } from "lucide-react";

import {
  isPushSupported,
  getPushStatus,
  enablePushNotifications,
  disablePushNotifications,
} from "../../services/pushService";

const PushNotificationSettings = () => {
  const [supported] = useState(() => isPushSupported());
  const [enabled, setEnabled] = useState(false);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const checkStatus = async () => {
      if (!supported) {
        setLoading(false);
        return;
      }

      try {
        const status = await getPushStatus();

        if (active) {
          setEnabled(status.subscribed);
          setHasSubscription(status.hasSubscription);
        }
      } catch (error) {
        if (active) {
          setError(
            error.response?.data?.message ||
              error.message ||
              "Unable to check notification status."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    checkStatus();

    return () => {
      active = false;
    };
  }, [supported]);

  const handleEnable = async () => {
    setLoading(true);
    setError("");

    try {
      const result = await enablePushNotifications();

      setEnabled(result.subscribed === true);
      setHasSubscription(true);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.message ||
          "Unable to enable notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async () => {
    setLoading(true);
    setError("");

    try {
      await disablePushNotifications();

      setEnabled(false);
      setHasSubscription(false);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          error.message ||
          "Unable to disable notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      className="rounded-xl border p-4"
      style={{
        background: "var(--surface, transparent)",
        borderColor: "var(--border, #e7e5e4)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-orange-500/10 p-3 text-orange-600">
            {enabled ? <Bell size={22} /> : <BellOff size={22} />}
          </div>

          <div>
            <h3 className="font-semibold">
              Push Notifications
            </h3>

            <p className="text-sm opacity-70">
              {!supported
                ? "Not supported on this browser."
                : loading
                  ? "Checking notification status..."
                  : enabled
                    ? "Notifications enabled on this device."
                    : "Receive debate updates on your device."}
            </p>
          </div>
        </div>

        {supported && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={enabled ? handleDisable : handleEnable}
              className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition disabled:opacity-50"
              style={{
                background: enabled
                  ? "#dc2626"
                  : "var(--primary, #c27043)",
              }}
            >
              {loading ? (
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                />
              ) : enabled ? (
                <BellOff size={16} />
              ) : (
                <Bell size={16} />
              )}

              {loading
                ? "Please wait..."
                : enabled
                  ? "Disable Notifications"
                  : "Enable Notifications"}
            </button>

            {!enabled && hasSubscription && !loading && (
              <button
                type="button"
                onClick={handleDisable}
                className="rounded-lg border px-3 py-2 text-sm"
              >
                Reset device
              </button>
            )}
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </section>
  );
};

export default PushNotificationSettings;
