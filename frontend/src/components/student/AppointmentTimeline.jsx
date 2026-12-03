import { Check, X } from "lucide-react";

import { cx } from "../../utils/classNames";

const STATE_TEXT = {
  done: "done",
  current: "current step",
  upcoming: "upcoming",
  terminal: "final status",
};

/**
 * AppointmentTimeline
 *
 * steps: the `steps` array from getAppointmentProgress():
 *        [{ key, label, state: "done" | "current" | "upcoming" | "terminal", tone? }]
 * Renders nothing when there are no steps (unknown / inconsistent status).
 */
function AppointmentTimeline({ steps = [], className }) {
  if (!steps.length) return null;

  return (
    <ol
      className={cx("sd-timeline", className)}
      aria-label="Appointment progress"
    >
      {steps.map((step) => (
        <li
          key={step.key}
          className={cx(
            "sd-timeline__step",
            `is-${step.state}`,
            step.tone && `sd-timeline__step--${step.tone}`,
          )}
          aria-current={step.state === "current" ? "step" : undefined}
        >
          <span className="sd-timeline__marker" aria-hidden="true">
            {step.state === "done" && <Check size={14} strokeWidth={3} />}
            {step.state === "terminal" && <X size={14} strokeWidth={3} />}
            {step.state === "current" && (
              <span className="sd-timeline__pulse" />
            )}
          </span>
          <span className="sd-timeline__label">
            {step.label}
            <span className="ql-sr-only"> ({STATE_TEXT[step.state]})</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export default AppointmentTimeline;
