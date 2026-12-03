import { cx } from "../../utils/classNames";

// Maps the real state reported by useQueueSocket to what the student sees.
const STATES = {
  connected: { label: "Live", tone: "success", detail: "connected" },
  connecting: { label: "Connecting", tone: "info", detail: "connecting" },
  reconnecting: { label: "Reconnecting", tone: "warning", detail: "reconnecting" },
  disconnected: { label: "Offline", tone: "danger", detail: "disconnected" },
  idle: { label: "Not connected", tone: "neutral", detail: "not connected" },
};

/**
 * ConnectionStatus
 *
 * status: "connected" | "connecting" | "reconnecting" | "disconnected" | "idle"
 *         (the `status` returned by useQueueSocket). Unknown values are shown
 *         as "Not connected" rather than guessed.
 */
function ConnectionStatus({ status, className }) {
  const meta = STATES[status] || STATES.idle;

  return (
    <span
      className={cx("sd-connection", `sd-connection--${meta.tone}`, className)}
      role="status"
      aria-live="polite"
    >
      <span className="sd-connection__dot" aria-hidden="true" />
      <span className="ql-sr-only">Live queue updates: {meta.detail}. </span>
      <span className="sd-connection__label" aria-hidden="true">
        {meta.label}
      </span>
    </span>
  );
}

export default ConnectionStatus;
