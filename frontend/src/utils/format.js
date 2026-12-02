// Date / time formatting helpers.
//
// They never throw: missing or invalid input returns the fallback ("—").
// The locale defaults to the browser's, like the existing toLocaleString()
// calls, but the default output style is shorter and consistent.

const FALLBACK = "—";

function toDate(value) {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function format(value, options, { locale, fallback = FALLBACK } = {}) {
  const date = toDate(value);
  if (!date) return fallback;
  return new Intl.DateTimeFormat(locale, options).format(date);
}

// e.g. "2 Dec 2026"
export function formatDate(value, settings) {
  return format(value, { dateStyle: "medium" }, settings);
}

// e.g. "3:45 PM"
export function formatTime(value, settings) {
  return format(value, { timeStyle: "short" }, settings);
}

// e.g. "2 Dec 2026, 3:45 PM"
export function formatDateTime(value, settings) {
  return format(value, { dateStyle: "medium", timeStyle: "short" }, settings);
}
