import { BellRing } from "lucide-react";

import { getAppointmentProgress } from "../../utils/appointmentProgress";

/**
 * TurnBanner
 *
 * Appears only while at least one appointment is really in the "called"
 * state (booked + queue_status called). Shows nothing otherwise.
 */
function TurnBanner({ appointments = [] }) {
  const called = appointments.filter(
    (appointment) => getAppointmentProgress(appointment).isCalled,
  );

  if (called.length === 0) return null;

  return (
    <section className="sd-turn-banner" role="alert">
      <span className="sd-turn-banner__icon" aria-hidden="true">
        <BellRing size={22} />
      </span>

      <div className="sd-turn-banner__body">
        <h2 className="sd-turn-banner__title">It&rsquo;s your turn</h2>
        <p className="sd-turn-banner__text">
          Please proceed to the department now.
        </p>

        <ul className="sd-turn-banner__list">
          {called.map((appointment) => (
            <li key={appointment.appointment_id}>
              <strong>{appointment.department_name}</strong>
              {appointment.token_number != null &&
                ` \u2014 Token #${appointment.token_number}`}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default TurnBanner;
