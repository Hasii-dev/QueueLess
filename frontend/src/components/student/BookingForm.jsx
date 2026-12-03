import { CalendarDays, PlusCircle } from "lucide-react";

import { Button, Card, FormField } from "../ui";

/**
 * BookingForm
 *
 * Presentational form for POST /appointments/book. All state, validation and
 * the request itself stay in StudentDashboard; this component only renders
 * the fields and reports changes.
 *
 * onDepartmentChange / onAppointmentTimeChange / onPurposeChange receive the
 * new string value. `booking` shows the submit spinner; `loading` (dashboard
 * data loading) disables the button, as before.
 */
const MIN_APPOINTMENT_DATETIME = new Date(
  Date.now() - new Date().getTimezoneOffset() * 60000
)
  .toISOString()
  .slice(0, 16);
function BookingForm({
  departments = [],
  departmentId,
  onDepartmentChange,
  appointmentTime,
  onAppointmentTimeChange,
  purpose,
  onPurposeChange,
  onSubmit,
  booking = false,
  loading = false,
}) {
  return (
    <Card
      id="book-appointment"
      className="sd-section"
      headingLevel={2}
      title="Book an Appointment"
      subtitle="Choose your department and preferred appointment time. Your request will be reviewed by staff."
      actions={
        <span className="sd-card-icon" aria-hidden="true">
          <PlusCircle size={22} />
        </span>
      }
    >
      <form className="sd-booking-form" onSubmit={onSubmit}>
        <FormField
          as="select"
          id="department"
          label="Select Department"
          value={departmentId}
          onChange={(e) => onDepartmentChange(e.target.value)}
          required
        >
          <option value="">Choose a department</option>
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </FormField>

        <FormField
          id="appointment-time"
          type="datetime-local"
          label="Appointment Date & Time"
          value={appointmentTime}
          min={MIN_APPOINTMENT_DATETIME}
          onChange={(e) => onAppointmentTimeChange(e.target.value)}
          required
        />

        <FormField
          as="textarea"
          id="purpose"
          className="sd-field--full"
          label="Purpose of Visit"
          rows={3}
          placeholder="Example: Document verification"
          value={purpose}
          onChange={(e) => onPurposeChange(e.target.value)}
          required
        />

        <div className="sd-booking-form__actions">
          <Button
            type="submit"
            loading={booking}
            disabled={loading}
            iconRight={<CalendarDays size={18} />}
          >
            {booking ? "Submitting..." : "Submit Appointment Request"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default BookingForm;
