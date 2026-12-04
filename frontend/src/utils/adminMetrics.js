// Pure helpers for the Admin dashboard (no React, no side effects).
//
// Everything here works on the data the existing admin endpoints already
// return; nothing is invented. Functions that need "today" take it as an
// argument so they stay pure and easy to test.

import { normalizeStatus } from "./status";

export const PAGE_SIZE = 10;

// ---------------------------------------------------------------------------
// Appointments
// ---------------------------------------------------------------------------

// The list endpoint returns `appointment_status`; `status` is kept as the same
// fallback the previous dashboard used.
export function getAppointmentStatus(appointment) {
  return normalizeStatus(appointment?.appointment_status || appointment?.status);
}

// Statuses the admin may set from the table (same four the backend accepts).
export const EDITABLE_APPOINTMENT_STATUSES = [
  { value: "booked", label: "Booked" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "no_show", label: "No show" },
];

export const APPOINTMENT_STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "booked", label: "Booked" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "no_show", label: "No show" },
  { value: "rejected", label: "Rejected" },
];

const APPOINTMENT_TONES = {
  pending: "warning",
  booked: "info",
  completed: "success",
  cancelled: "danger",
  rejected: "danger",
  no_show: "neutral",
};

const QUEUE_TONES = {
  waiting: "warning",
  called: "violet",
  served: "success",
  skipped: "danger",
};

const ROLE_TONES = {
  admin: "violet",
  staff: "info",
  student: "neutral",
};

export function getAppointmentTone(status) {
  return APPOINTMENT_TONES[normalizeStatus(status)] || "neutral";
}

export function getQueueTone(status) {
  return QUEUE_TONES[normalizeStatus(status)] || "neutral";
}

export function getRoleTone(role) {
  return ROLE_TONES[normalizeStatus(role)] || "neutral";
}

// ---------------------------------------------------------------------------
// Searching and paging
// ---------------------------------------------------------------------------

// True when any value contains the (trimmed, case-insensitive) query.
export function matchesSearch(query, values) {
  const needle = String(query || "").toLowerCase().trim();
  if (!needle) return true;

  return values.some((value) =>
    String(value ?? "")
      .toLowerCase()
      .includes(needle),
  );
}

// Slices a list for one page. An out-of-range page is clamped, so a list that
// shrinks (after a search, filter or delete) never shows an empty page.
export function paginate(items, page, pageSize = PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const start = (currentPage - 1) * pageSize;

  return {
    pageItems: items.slice(start, start + pageSize),
    totalPages,
    currentPage,
  };
}

// Counts items per key: countBy(list, getKey) -> { key: count }
export function countBy(items, getKey) {
  return items.reduce((counts, item) => {
    const key = getKey(item);
    counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {});
}

// ---------------------------------------------------------------------------
// Chart data
// ---------------------------------------------------------------------------

const localDayKey = (date) =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

/**
 * Appointments per calendar day for the `rangeDays` days ending on the day of
 * `referenceDate` (local time, oldest first).
 *
 * Returns:
 *   buckets  [{ key, date, count, byStatus }]
 *   total    appointments scheduled inside the range
 *   upcoming appointments scheduled after the range (later than today)
 *   peak     the highest daily count in the range
 */
export function buildDailyActivity(appointments, rangeDays, referenceDate) {
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const tomorrow = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + 1,
  );

  const buckets = [];
  const byKey = new Map();

  for (let offset = rangeDays - 1; offset >= 0; offset -= 1) {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - offset,
    );
    const bucket = { key: localDayKey(date), date, count: 0, byStatus: {} };

    buckets.push(bucket);
    byKey.set(bucket.key, bucket);
  }

  let total = 0;
  let upcoming = 0;

  appointments.forEach((appointment) => {
    if (!appointment?.appointment_time) return;

    const when = new Date(appointment.appointment_time);
    if (Number.isNaN(when.getTime())) return;

    const bucket = byKey.get(localDayKey(when));

    if (bucket) {
      const status = getAppointmentStatus(appointment) || "unknown";

      bucket.count += 1;
      bucket.byStatus[status] = (bucket.byStatus[status] || 0) + 1;
      total += 1;
    } else if (when >= tomorrow) {
      upcoming += 1;
    }
  });

  return {
    buckets,
    total,
    upcoming,
    peak: buckets.reduce((max, bucket) => Math.max(max, bucket.count), 0),
  };
}

// Whole-number y-axis ticks for a bar chart: { ticks: [0, 5, 10, ...], max }.
export function getAxisTicks(peak) {
  const top = Math.max(1, Math.ceil(peak));

  if (top <= 4) {
    return { ticks: Array.from({ length: top + 1 }, (_, i) => i), max: top };
  }

  const rawStep = top / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step =
    [1, 2, 5, 10].map((factor) => factor * magnitude).find((s) => s >= rawStep) ||
    10 * magnitude;
  const max = Math.ceil(top / step) * step;

  return {
    ticks: Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step),
    max,
  };
}

// Users by role, from the dashboard stats. Administrators are what is left
// after students and staff are taken from the total.
export function getUserSegments(stats) {
  const total = Number(stats?.total_users) || 0;
  const students = Number(stats?.total_students) || 0;
  const staff = Number(stats?.total_staff) || 0;
  const admins = Math.max(total - students - staff, 0);

  return [
    { key: "students", label: "Students", value: students, tone: "teal" },
    { key: "staff", label: "Staff", value: staff, tone: "info" },
    { key: "admins", label: "Administrators", value: admins, tone: "violet" },
  ];
}

// Queue tokens by status, from the dashboard stats.
export function getQueueSegments(stats) {
  return [
    { key: "waiting", label: "Waiting", value: Number(stats?.waiting_tokens) || 0, tone: "warning" },
    { key: "called", label: "Called", value: Number(stats?.called_tokens) || 0, tone: "violet" },
    { key: "served", label: "Served", value: Number(stats?.served_tokens) || 0, tone: "success" },
    { key: "skipped", label: "Skipped", value: Number(stats?.skipped_tokens) || 0, tone: "danger" },
  ];
}

// Appointments by status, from the full appointment list.
export function getAppointmentSegments(appointments) {
  const counts = countBy(appointments, getAppointmentStatus);

  return [
    { key: "pending", label: "Pending", tone: "warning" },
    { key: "booked", label: "Booked", tone: "info" },
    { key: "completed", label: "Completed", tone: "success" },
    { key: "cancelled", label: "Cancelled", tone: "danger" },
    { key: "no_show", label: "No show", tone: "neutral" },
    { key: "rejected", label: "Rejected", tone: "danger" },
  ].map((segment) => ({ ...segment, value: counts[segment.key] || 0 }));
}
