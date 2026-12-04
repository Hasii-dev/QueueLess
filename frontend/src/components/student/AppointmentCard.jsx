import { CalendarDays, Clock } from "lucide-react";

import { StatusBadge } from "../ui";
import { cx } from "../../utils/classNames";
import { formatDateTime } from "../../utils/format";
import { formatStatusLabel } from "../../utils/status";
import { getAppointmentProgress } from "../../utils/appointmentProgress";
import AppointmentTimeline from "./AppointmentTimeline";

// Same fallbacks the dashboard has always shown for the queue token.
function getTokenText(appointment) {
  if (appointment.token_number != null) return `#${appointment.token_number}`;
  if (appointment.appointment_status === "rejected") return "No token";
  if (appointment.appointment_status === "pending") return "Awaiting approval";
  return "Not available";
}

/**
 * AppointmentCard
 *
 * One appointment from GET /appointments/my. Everything shown comes from the
 * appointment itself; the badge and timeline come from getAppointmentProgress.
 */
function AppointmentCard({ appointment }) {
  const progress = getAppointmentProgress(appointment);

  return (
    <article className={cx("sd-appointment", progress.isCalled && "is-called")}>
      <div className="sd-appointment__top">
        <span className="sd-appointment__icon" aria-hidden="true">
          <CalendarDays size={22} />
        </span>

        <div className="sd-appointment__info">
          <h3 className="sd-appointment__title">
            {appointment.department_name}
          </h3>
          <p className="sd-appointment__text">
            <strong>Purpose:</strong> {appointment.purpose || "Not specified"}
          </p>
          <p className="sd-appointment__text sd-appointment__time">
            <Clock size={14} aria-hidden="true" />
            {formatDateTime(appointment.appointment_time)}
          </p>
        </div>

        <StatusBadge tone={progress.tone} label={progress.label} />
      </div>

      <div className="sd-appointment__queue">
        <div className="sd-token">
          <span className="sd-token__label">QUEUE TOKEN</span>
          <strong className="sd-token__value">{getTokenText(appointment)}</strong>
        </div>

        <span className="sd-appointment__queue-status">
          Queue:{" "}
          {appointment.queue_status
            ? formatStatusLabel(appointment.queue_status)
            : "Not available"}
        </span>
      </div>

      <AppointmentTimeline steps={progress.steps} />
    </article>
  );
}

export default AppointmentCard;
