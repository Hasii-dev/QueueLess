// Pure helper: turns an appointment's backend statuses into a progress model
// for the Student dashboard (badge + timeline). No React, no side effects.
//
// Verified backend lifecycle (appointment_status / queue_status):
//   pending                          -> Request submitted
//   booked                           -> Approved (no queue entry yet)
//   booked  + queue waiting          -> Waiting
//   booked  + queue called           -> Called
//   completed + queue served         -> Completed
//   rejected                         -> Rejected (terminal alternative)
//   skipped                          -> Skipped  (terminal alternative)
//
// Anything else (missing or inconsistent values, e.g. "completed" without
// "served") returns state "unknown" with no timeline, so the UI never shows a
// completion or any other progress that the data does not support.
// There is intentionally no "cancelled" state.

import { formatStatusLabel, normalizeStatus } from "./status";

const MAIN_PATH = [
  { key: "pending", label: "Request submitted", tone: "warning" },
  { key: "approved", label: "Approved", tone: "info" },
  { key: "waiting", label: "Waiting", tone: "info" },
  { key: "called", label: "Called", tone: "violet" },
  { key: "completed", label: "Completed", tone: "success" },
];

const TERMINAL = {
  rejected: { key: "rejected", label: "Rejected", tone: "danger" },
  skipped: { key: "skipped", label: "Skipped", tone: "danger" },
};

function buildMainPath(stateKey) {
  const currentIndex = MAIN_PATH.findIndex((step) => step.key === stateKey);
  const isFinished = stateKey === "completed";

  return MAIN_PATH.map((step, index) => ({
    key: step.key,
    label: step.label,
    state: isFinished || index < currentIndex ? "done" : index === currentIndex ? "current" : "upcoming",
  }));
}

function mainResult(stateKey) {
  const meta = MAIN_PATH.find((step) => step.key === stateKey);
  return {
    state: stateKey,
    label: meta.label,
    tone: meta.tone,
    steps: buildMainPath(stateKey),
    terminal: stateKey === "completed",
    isCalled: stateKey === "called",
  };
}

function terminalResult(stateKey, doneSteps) {
  const meta = TERMINAL[stateKey];
  return {
    state: stateKey,
    label: meta.label,
    tone: meta.tone,
    steps: [
      ...doneSteps.map((key) => {
        const step = MAIN_PATH.find((item) => item.key === key);
        return { key: step.key, label: step.label, state: "done" };
      }),
      { key: meta.key, label: meta.label, state: "terminal", tone: meta.tone },
    ],
    terminal: true,
    isCalled: false,
  };
}

function unknownResult(appointmentStatus) {
  // Never surface "Completed" for an unverified completion.
  const label =
    appointmentStatus && appointmentStatus !== "completed"
      ? formatStatusLabel(appointmentStatus)
      : "Status unavailable";

  return { state: "unknown", label, tone: "neutral", steps: [], terminal: false, isCalled: false };
}

/**
 * @param {{appointment_status?: string, queue_status?: string}} appointment
 * @returns {{
 *   state: "pending"|"approved"|"waiting"|"called"|"completed"|"rejected"|"skipped"|"unknown",
 *   label: string,
 *   tone: "info"|"success"|"danger"|"violet"|"warning"|"neutral",
 *   steps: Array<{key: string, label: string, state: "done"|"current"|"upcoming"|"terminal", tone?: string}>,
 *   terminal: boolean,
 *   isCalled: boolean
 * }}
 */
export function getAppointmentProgress(appointment) {
  const appointmentStatus = normalizeStatus(appointment?.appointment_status);
  const queueStatus = normalizeStatus(appointment?.queue_status);

  if (appointmentStatus === "rejected") {
    return terminalResult("rejected", ["pending"]);
  }

  if (appointmentStatus === "completed") {
    // Strict rule: both values must agree before showing a completion.
    return queueStatus === "served"
      ? mainResult("completed")
      : unknownResult(appointmentStatus);
  }

  if (appointmentStatus === "pending") {
    return mainResult("pending");
  }

  if (appointmentStatus === "skipped") {
    return terminalResult("skipped", ["pending", "approved"]);
  }

  if (appointmentStatus === "booked") {
    if (queueStatus === "called") return mainResult("called");
    if (queueStatus === "waiting") return mainResult("waiting");
    if (queueStatus === "skipped") return terminalResult("skipped", ["pending", "approved"]);
    if (queueStatus === "") return mainResult("approved");
  }

  return unknownResult(appointmentStatus);
}

export default getAppointmentProgress;
