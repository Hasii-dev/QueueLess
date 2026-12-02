// Status helpers for appointments and queue entries.
//
// The tone mapping mirrors the existing getStatusClass() in Dashboard.jsx,
// so migrating a screen later keeps the same colours:
//   completed / served                       -> success (green)
//   cancelled / skipped / rejected           -> danger  (red)
//   booked / waiting / pending               -> info    (blue)
//   called                                   -> violet
// "approved" is also treated as success. Unknown values fall back to neutral.

const STATUS_TONES = {
  completed: "success",
  served: "success",
  approved: "success",
  cancelled: "danger",
  skipped: "danger",
  rejected: "danger",
  booked: "info",
  waiting: "info",
  pending: "info",
  called: "violet",
};

export function normalizeStatus(status) {
  return typeof status === "string" ? status.trim().toLowerCase() : "";
}

// "waiting" -> "Waiting", "no_show" -> "No show"
export function formatStatusLabel(status) {
  const value = normalizeStatus(status).replace(/[_-]+/g, " ");
  if (!value) return "Unknown";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function getStatusTone(status) {
  return STATUS_TONES[normalizeStatus(status)] || "neutral";
}

export function getStatusMeta(status) {
  return { tone: getStatusTone(status), label: formatStatusLabel(status) };
}
